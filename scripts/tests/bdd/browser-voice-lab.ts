import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { WebSocketServer, type WebSocket as ServerSocket } from "ws";

import {
  createBrowserVoiceSessionClient,
  type ServerVoiceMessage,
} from "../../../src/client/browser/index.js";
import {
  createBrowserVoiceService,
  createRealtimeVoiceSession,
  noopLogger,
  type BrowserVoiceServiceConfig,
  type RealtimeVoiceSessionDeps,
} from "../../../src/server/index.js";
import { delay, FakeRealtimeProvider, waitFor } from "./fake-realtime-provider.js";

/** A real browser client talking to a real voice service over a local socket;
    only the realtime model is simulated. */
export async function startLab(
  config: Pick<BrowserVoiceServiceConfig, "onSessionEnded"> = {},
  timing: { connectDelayMs?: number; sessionDelayMs?: number } = {},
  sessionDeps: Omit<RealtimeVoiceSessionDeps, "provider"> = {},
) {
  const provider = new FakeRealtimeProvider(timing);
  const service = createBrowserVoiceService({
    ...config,
    logger: noopLogger,
    createSession: async (request, callbacks) => {
      if (timing.sessionDelayMs) await delay(timing.sessionDelayMs);
      return createRealtimeVoiceSession(
        { sessionId: request.sessionId, channel: "voice" },
        { ...sessionDeps, provider },
        callbacks,
      );
    },
  });
  const sockets = new Set<ServerSocket>();
  let connections = 0;
  const server = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  server.on("connection", (socket) => {
    connections += 1;
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    service.handleBrowserStream(socket);
  });
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;

  const received: Array<ServerVoiceMessage["type"]> = [];
  const client = createBrowserVoiceSessionClient({
    audioMode: "silent",
    getWsUrl: () => `ws://127.0.0.1:${port}`,
    callbacks: { onMessage: (message) => received.push(message.type) },
  });

  return {
    client,
    provider,
    received,
    service,
    sockets,
    connectionCount: () => connections,
    connect: async () => {
      void client.connect();
      await waitFor("the session to start", () => client.current.state === "listening");
    },
    close: async () => {
      client.destroy();
      await service.shutdown();
      for (const socket of sockets) socket.terminate();
      server.close();
    },
  };
}
