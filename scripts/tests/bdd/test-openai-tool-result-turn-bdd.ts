import { OpenAIRealtimeTransport } from "../../../src/server/index.js";
import { assert } from "./fake-realtime-provider.js";

const results = [
  await scenarioResultWaitsForTheRunningResponse(),
  await scenarioResultAnswersAtOnceWhenTheModelIsIdle(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

/** The API rejects "response.create" while a response is running. An approval
    can land at any moment, including while the agent is speaking. */
async function scenarioResultWaitsForTheRunningResponse() {
  const { transport, sent, receive } = connectedTransport();
  receive({ type: "response.created", response: { id: "resp-1" } });
  await transport.submitFunctionResult("call-1", { ok: true });
  await transport.submitFunctionResult("call-2", { ok: true });
  assert(
    sent.join() === "conversation.item.create,conversation.item.create",
    `the results must be stored without asking for a response, got ${sent.join()}`,
  );
  receive({ type: "response.done", response: { id: "resp-1", status: "completed" } });
  assert(
    sent.filter((type) => type === "response.create").length === 1,
    `one response must cover both results, got ${sent.join()}`,
  );
  receive({ type: "response.created", response: { id: "resp-2" } });
  receive({ type: "response.done", response: { id: "resp-2", status: "completed" } });
  assert(
    sent.filter((type) => type === "response.create").length === 1,
    "the queued response must be created once",
  );
  return "result-waits-for-the-running-response";
}

async function scenarioResultAnswersAtOnceWhenTheModelIsIdle() {
  const { transport, sent } = connectedTransport();
  await transport.submitFunctionResult("call-1", { ok: true });
  assert(sent.join() === "conversation.item.create,response.create", `got ${sent.join()}`);
  return "result-answers-at-once-when-the-model-is-idle";
}

/** The endpoint is not configurable, so the socket is replaced by a recorder. */
function connectedTransport() {
  const transport = new OpenAIRealtimeTransport({ apiKey: "test" });
  const sent: string[] = [];
  const internals = transport as unknown as {
    ws: { send(data: string): void; close(): void };
    _state: string;
    handleMessage(data: Buffer): unknown;
  };
  internals.ws = {
    send: (data) => sent.push((JSON.parse(data) as { type: string }).type),
    close: () => undefined,
  };
  internals._state = "connected";
  return {
    transport,
    sent,
    receive: (event: unknown) => {
      internals.handleMessage(Buffer.from(JSON.stringify(event)));
    },
  };
}
