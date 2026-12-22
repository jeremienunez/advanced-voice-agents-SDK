import type { IVoiceSession } from "../../agent/types/session.types.js";
import { adaptPcm16SampleRate, resolveSampleRate } from "./audio.js";
import {
  type BrowserVoiceMediaBridge,
  createBrowserMediaBridgeDefinition,
  createDefaultBrowserMediaBridgeFactory,
} from "./media-bridge.js";
import { WS_OPEN } from "./protocol.js";
import type {
  BrowserVoiceServiceConfig,
  BrowserVoiceSessionRequest,
  BrowserVoiceSocket,
} from "./types.js";

/** Wires one browser socket to one voice session, resampling on the way in. */
export function createSessionMediaBridge(input: {
  media: BrowserVoiceServiceConfig["media"];
  request: BrowserVoiceSessionRequest;
  socket: BrowserVoiceSocket;
  browserSampleRate: number;
  getSession: () => IVoiceSession | null;
}): BrowserVoiceMediaBridge {
  const { media, request, socket, browserSampleRate } = input;
  const llmInputSampleRate = resolveSampleRate(
    media?.llmInputSampleRate,
    request,
    browserSampleRate,
  );
  const factory = media?.bridgeFactory ?? createDefaultBrowserMediaBridgeFactory();
  const mediaBridge = factory.createMediaBridge({
    definition:
      media?.bridgeDefinition ?? createBrowserMediaBridgeDefinition(browserSampleRate),
    browserSampleRate,
    llmInputSampleRate,
    options: {
      config: {
        enableAgc: media?.enableAgc ?? true,
        enableRnnoise: media?.enableRnnoise ?? false,
        enableNoiseGate: media?.enableNoiseGate ?? true,
      },
      onAudioToBrowser: (buffer) => {
        if (socket.readyState === WS_OPEN) socket.send(buffer);
      },
    },
    metadata: { sessionId: request.sessionId, provider: request.provider },
  });
  mediaBridge.onAudioToLlm((chunk) => {
    input.getSession()?.handleAudio(
      adaptPcm16SampleRate(
        chunk.payload,
        chunk.sampleRate || browserSampleRate,
        llmInputSampleRate,
      ),
    );
  });
  return mediaBridge;
}
