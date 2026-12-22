import type {
  AudioChunk,
  IRealtimeProvider,
  ProviderError,
  ProviderFunctionCall,
  RealtimeSessionUpdate,
  TransportState,
} from "../../../src/server/index.js";

/** Scriptable realtime provider: tests emit what a model would say or call and
    read back what the session submitted. Like the real transports, it refuses
    to send anything once disconnected. */
export class FakeRealtimeProvider implements IRealtimeProvider {
  readonly providerId = "fake-realtime";
  state: TransportState = "disconnected";
  lastSpeechEndMs: number | null = null;
  currentResponseItemId: string | null = null;
  disconnectCount = 0;
  readonly submittedResults: Array<{ callId: string; result: unknown }> = [];
  private functionHandler: ((call: ProviderFunctionCall) => void) | null = null;
  private transcriptHandler:
    | ((text: string, isFinal: boolean, role?: "user" | "assistant") => void)
    | null = null;

  constructor(private readonly options: { connectDelayMs?: number } = {}) {}

  get isConnected(): boolean {
    return this.state === "connected";
  }

  async connect(): Promise<void> {
    if (this.options.connectDelayMs) await delay(this.options.connectDelayMs);
    this.state = "connected";
  }

  async disconnect(): Promise<void> {
    this.disconnectCount += 1;
    this.state = "disconnected";
  }

  async dispose(): Promise<void> {
    await this.disconnect();
  }

  async submitFunctionResult(callId: string, result: unknown): Promise<void> {
    if (!this.isConnected) throw new Error("Not connected");
    this.submittedResults.push({ callId, result });
  }

  onFunctionCall(handler: (call: ProviderFunctionCall) => void): void {
    this.functionHandler = handler;
  }

  onTranscript(
    handler: (text: string, isFinal: boolean, role?: "user" | "assistant") => void,
  ): void {
    this.transcriptHandler = handler;
  }

  emitFunctionCall(callId: string, name: string, args: unknown): void {
    this.functionHandler?.({ callId, name, arguments: JSON.stringify(args) });
  }

  emitTranscript(text: string, role: "user" | "assistant"): void {
    this.transcriptHandler?.(text, true, role);
  }

  async sendAudio(_chunk: AudioChunk): Promise<void> {}
  async updateSession(_config: RealtimeSessionUpdate): Promise<void> {}
  async createResponse(_options?: Record<string, unknown>): Promise<void> {}
  async cancelResponse(): Promise<void> {}
  async truncateResponse(): Promise<void> {}
  onAudio(_handler: (chunk: AudioChunk) => void): void {}
  onSpeechStarted(_handler: () => void): void {}
  onSpeechStopped(_handler: (audioEndMs?: number) => void): void {}
  onResponseStarted(_handler: (responseId: string) => void): void {}
  onResponseCompleted(_handler: (responseId: string) => void): void {}
  onError(_handler: (error: ProviderError) => void): void {}
}

export async function waitFor(
  description: string,
  predicate: () => boolean,
  timeoutMs = 2_000,
): Promise<void> {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) {
      throw new Error(`timed out waiting for ${description}`);
    }
    await delay(5);
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
