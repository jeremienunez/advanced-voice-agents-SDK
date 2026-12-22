import { DEFAULT_CONFIG_URL } from "../api/constants.js";
import { createDemoServer } from "./demo-server.js";
import { DemoVoiceSocket } from "./demo-socket.js";

const THINKING_MS = 450;

/** Runs the whole studio in the browser, with sample agents and a scripted
    call: no server, no key, no microphone. Built only when
    VITE_STUDIO_DEMO=1. */
export function installDemo(): void {
  const origin = new URL(DEFAULT_CONFIG_URL).origin;
  const answer = createDemoServer();
  const realFetch = window.fetch.bind(window);

  const demoFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.origin !== origin) return realFetch(input, init);
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
    if (init?.method === "POST") {
      await new Promise((resolve) => setTimeout(resolve, THINKING_MS));
    }
    return Response.json(answer(url.pathname, body));
  };
  window.fetch = demoFetch as typeof window.fetch;
  window.WebSocket = DemoVoiceSocket as unknown as typeof WebSocket;
}
