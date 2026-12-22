import { revokeWorkletURLs } from "../audio-worklet.js";
import type {
  ClientVoiceMessage,
  ServerVoiceMessage,
  VoiceProvider,
  VoiceSessionStartOptions,
} from "../types.js";
import { VoiceWebSocketClient } from "../voice-ws.js";
import { pcm16BandLevels, pcm16OutputLevel, smoothAudioLevel } from "./audio-level.js";
import {
  type BrowserAudioNodes,
  createMicrophoneAudioNodes,
  releaseAudioNodes,
} from "./audio-nodes.js";
import { reduceServerMessage, ZERO_BANDS } from "./message-reducer.js";
import { SessionDrain } from "./session-drain.js";
import { checkBrowserVoiceSupport } from "./support.js";
import type {
  BrowserVoiceSessionClientOptions,
  BrowserVoiceSessionSnapshot,
} from "./types.js";
import { cloneSnapshot, INITIAL_SNAPSHOT } from "./snapshot.js";

export class BrowserVoiceSessionClient {
  private audioNodes: BrowserAudioNodes | null = null;
  private wsClient: VoiceWebSocketClient | null = null;
  private drain: SessionDrain | null = null;
  private connectAttempt = 0;
  private durationTimer: ReturnType<typeof setInterval> | null = null;
  private silenceTimer: ReturnType<typeof setInterval> | null = null;
  private startedAt = 0;
  private muted = false;
  private lastOutputLevelAt = 0;
  private snapshot: BrowserVoiceSessionSnapshot = { ...INITIAL_SNAPSHOT };

  constructor(private readonly options: BrowserVoiceSessionClientOptions) {}

  get current(): BrowserVoiceSessionSnapshot {
    return cloneSnapshot(this.snapshot);
  }

  async connect(
    options?: VoiceProvider | VoiceSessionStartOptions,
  ): Promise<void> {
    if (
      this.snapshot.state !== "idle" &&
      this.snapshot.state !== "ended" &&
      this.snapshot.state !== "error"
    ) {
      return;
    }

    const audioMode = this.options.audioMode ?? "microphone";
    if (audioMode === "microphone") {
      const support = checkBrowserVoiceSupport();
      if (!support.supported) {
        this.fail(support.reason ?? "Browser voice is not supported");
        return;
      }
    }

    this.releaseSocket();
    const attempt = ++this.connectAttempt;
    const isCurrent = () => attempt === this.connectAttempt;
    this.muted = false;
    this.updateSnapshot({ ...INITIAL_SNAPSHOT, state: "connecting" });

    try {
      await this.cleanupAudio();
      const audioNodes =
        audioMode === "microphone"
          ? await createMicrophoneAudioNodes(this.options.audio)
          : null;
      if (!isCurrent()) return await releaseAudioNodes(audioNodes);
      this.audioNodes = audioNodes;

      const wsClient = new VoiceWebSocketClient({
        onAudio: (buffer) => {
          if (!isCurrent() || this.drain) return;
          this.publishOutputLevel(buffer);
          audioNodes?.playbackNode.port.postMessage(buffer, [buffer]);
        },
        onMessage: (message) => {
          if (isCurrent()) this.handleServerMessage(message);
        },
        onOpen: () => {
          const startOptions =
            typeof options === "string"
              ? { provider: options }
              : (options ?? {});
          const message: ClientVoiceMessage = {
            type: "session.start",
            ...startOptions,
          };
          wsClient.sendControl(message);
        },
        onClose: () => {
          if (isCurrent()) this.handleSocketClosed();
        },
        onError: () => {
          if (isCurrent() && !this.drain) this.fail("WebSocket connection error");
        },
      });
      this.wsClient = wsClient;

      if (audioNodes) {
        audioNodes.captureNode.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
          if (!this.muted && !this.drain) wsClient.sendAudio(event.data);
        };
      } else {
        this.startSilentAudioPump(wsClient);
      }

      this.startedAt = Date.now();
      this.durationTimer = setInterval(() => {
        this.updateSnapshot({
          ...this.snapshot,
          durationMs: Date.now() - this.startedAt,
        });
      }, 1000);

      const url = await this.options.getWsUrl();
      if (isCurrent()) wsClient.connect(url);
    } catch (error) {
      if (!isCurrent()) return;
      this.fail(error instanceof Error ? error.message : "Failed to connect");
      await this.cleanupAudio();
    }
  }

  /** Hangs up at once, then keeps listening until the server has reported the
      session summary and its learning outcome. The transcript stays readable. */
  disconnect(): void {
    if (this.drain || this.snapshot.state === "idle") return;
    if (!this.wsClient?.isConnected) {
      this.releaseSocket();
      void this.cleanupAudio();
      this.markEnded();
      return;
    }
    this.wsClient.sendControl({ type: "session.end" });
    this.beginDrain();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.audioNodes?.mediaStream.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
    this.updateSnapshot({ ...this.snapshot, isMuted: muted });
  }

  toggleMute(): void {
    this.setMuted(!this.muted);
  }

  destroy(): void {
    this.releaseSocket();
    void this.cleanupAudio();
    revokeWorkletURLs();
  }

  private handleServerMessage(message: ServerVoiceMessage): void {
    this.options.callbacks?.onMessage?.(message);
    if (message.type === "session.ended" && !this.drain) this.beginDrain();

    if (this.drain) {
      /* the hang-up raced the session start: ask again now that it exists */
      if (message.type === "session.started") {
        this.wsClient?.sendControl({ type: "session.end" });
        this.updateSnapshot({ ...this.snapshot, sessionId: message.sessionId });
        return;
      }
      if (message.type !== "session.error") {
        this.updateSnapshot(reduceServerMessage(this.snapshot, message));
      }
      this.drain.observe(message);
      return;
    }

    if (message.type === "session.error") {
      this.fail(message.error.message);
      return;
    }
    this.updateSnapshot(reduceServerMessage(this.snapshot, message));
  }

  private handleSocketClosed(): void {
    if (this.drain) {
      this.drain.finish();
      return;
    }
    if (this.snapshot.state !== "idle") this.markEnded();
  }

  private beginDrain(): void {
    void this.cleanupAudio();
    this.markEnded();
    this.drain = new SessionDrain(() => this.releaseSocket());
  }

  private markEnded(): void {
    if (this.snapshot.state === "ended") return;
    this.updateSnapshot({
      ...this.snapshot,
      state: "ended",
      outputLevel: 0,
      outputBands: ZERO_BANDS,
    });
  }

  /** Drops the current socket and turns every pending callback into a no-op. */
  private releaseSocket(): void {
    this.connectAttempt += 1;
    this.drain?.cancel();
    this.drain = null;
    this.wsClient?.disconnect();
    this.wsClient = null;
  }

  private async cleanupAudio(): Promise<void> {
    if (this.durationTimer) clearInterval(this.durationTimer);
    if (this.silenceTimer) clearInterval(this.silenceTimer);
    this.durationTimer = null;
    this.silenceTimer = null;
    const audioNodes = this.audioNodes;
    this.audioNodes = null;
    await releaseAudioNodes(audioNodes);
  }

  private startSilentAudioPump(wsClient: VoiceWebSocketClient): void {
    const frame = new ArrayBuffer(960 * 2);
    this.silenceTimer = setInterval(() => {
      if (!this.muted) wsClient.sendAudio(frame.slice(0));
    }, 40);
  }

  private publishOutputLevel(buffer: ArrayBuffer): void {
    const now = performance.now();
    const outputLevel = smoothAudioLevel(
      this.snapshot.outputLevel,
      pcm16OutputLevel(buffer),
    );

    if (
      now - this.lastOutputLevelAt < 48 &&
      Math.abs(outputLevel - this.snapshot.outputLevel) < 0.035
    ) {
      return;
    }

    this.lastOutputLevelAt = now;
    /* playback contract is PCM16 mono 24kHz (PlaybackProcessor ring) */
    const outputBands = pcm16BandLevels(buffer, 24_000);
    this.updateSnapshot({ ...this.snapshot, outputLevel, outputBands });
  }

  private fail(message: string): void {
    const error = new Error(message);
    this.options.callbacks?.onError?.(error);
    this.updateSnapshot({
      ...this.snapshot,
      state: "error",
      outputLevel: 0,
      outputBands: ZERO_BANDS,
      error: message,
    });
  }

  private updateSnapshot(snapshot: BrowserVoiceSessionSnapshot): void {
    this.snapshot = snapshot;
    this.options.callbacks?.onSnapshot?.(this.current);
  }
}

export function createBrowserVoiceSessionClient(
  options: BrowserVoiceSessionClientOptions,
): BrowserVoiceSessionClient {
  return new BrowserVoiceSessionClient(options);
}
