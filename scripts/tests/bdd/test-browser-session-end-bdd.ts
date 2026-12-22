import type { VoiceLearningSummary } from "../../../src/client/browser/index.js";
import { SessionDrain } from "../../../src/client/browser/session/session-drain.js";
import { startLab } from "./browser-voice-lab.js";
import { assert, delay, waitFor } from "./fake-realtime-provider.js";

const results = [
  await scenarioHangUpKeepsTranscriptAndReceivesLearning(),
  await scenarioReconnectReplacesThePreviousSession(),
  await scenarioServerClosingDuringDrainDoesNotReconnect(),
  await scenarioHangUpWhileConnectingClosesTheProviderOnce(),
  await scenarioSocketLostWhileStartingClosesTheProvider(),
  await scenarioDrainGivesUpOnASilentServer(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));
process.exit(0);

async function scenarioHangUpKeepsTranscriptAndReceivesLearning() {
  let endedSessions = 0;
  const lab = await startLab({
    onSessionEnded: async (_input, emitStatus) => {
      endedSessions += 1;
      emitStatus(learning("queued"));
      await delay(150);
      emitStatus(learning("applied"));
    },
  });
  await lab.connect();
  lab.provider.emitTranscript("Bonjour, je vous écoute.", "assistant");
  await waitFor("the transcript", () => lab.client.current.transcript.length === 1);

  lab.client.disconnect();
  assert(lab.client.current.state === "ended", "hanging up must end the session at once");
  await waitFor("the learning outcome", () => {
    return lab.client.current.learning?.status === "applied";
  });
  await waitFor("the socket to close", () => lab.sockets.size === 0);

  const snapshot = lab.client.current;
  assert(snapshot.state === "ended", `late messages must not reopen it, got ${snapshot.state}`);
  assert(snapshot.transcript.length === 1, "the transcript must survive the hang-up");
  assert(lab.received.includes("session.ended"), "the session summary must be received");
  assert(endedSessions === 1, `learning must run once, ran ${endedSessions} times`);
  await lab.close();
  return "hang-up-keeps-transcript-and-receives-learning";
}

async function scenarioReconnectReplacesThePreviousSession() {
  const lab = await startLab({ onSessionEnded: () => delay(100) });
  await lab.connect();
  lab.provider.emitTranscript("Première session", "user");
  await waitFor("the transcript", () => lab.client.current.transcript.length === 1);
  const firstSessionId = lab.client.current.sessionId;

  lab.client.disconnect();
  await lab.connect();

  const snapshot = lab.client.current;
  assert(snapshot.sessionId !== firstSessionId, "a new session must be opened");
  assert(snapshot.transcript.length === 0, "a new session must start with a blank transcript");
  await waitFor("the previous socket to close", () => lab.sockets.size === 1);
  await delay(50);
  assert(
    lab.client.current.state === "listening",
    "messages from the previous socket must not touch the new session",
  );
  await lab.close();
  return "reconnect-replaces-the-previous-session";
}

async function scenarioServerClosingDuringDrainDoesNotReconnect() {
  const lab = await startLab({ onSessionEnded: () => delay(5_000) });
  await lab.connect();
  lab.client.disconnect();
  await waitFor("the session summary", () => lab.received.includes("session.ended"));
  for (const socket of lab.sockets) socket.close();
  await delay(1_200);
  assert(lab.connectionCount() === 1, "a finished session must not reconnect");
  assert(lab.client.current.state === "ended", "the session must stay ended");
  await lab.close();
  return "server-closing-during-drain-does-not-reconnect";
}

async function scenarioHangUpWhileConnectingClosesTheProviderOnce() {
  const lab = await startLab({}, { connectDelayMs: 120 });
  void lab.client.connect();
  await waitFor("the server session", () => lab.service.activeSessionCount === 1);
  lab.client.disconnect();
  await waitFor("the server to forget the session", () => lab.service.activeSessionCount === 0);
  await delay(200);
  assert(!lab.provider.isConnected, "a provider that connects after the hang-up must be closed");
  assert(!lab.received.includes("session.started"), "an ended session must not be announced");
  await lab.close();
  return "hang-up-while-connecting-closes-the-provider";
}

async function scenarioSocketLostWhileStartingClosesTheProvider() {
  const lab = await startLab({}, { sessionDelayMs: 100 });
  void lab.client.connect();
  await waitFor("the socket", () => lab.sockets.size === 1);
  await delay(30);
  lab.client.destroy();
  await delay(250);
  assert(lab.service.activeSessionCount === 0, "no session may outlive its socket");
  assert(!lab.provider.isConnected, "no provider connection may outlive its socket");
  await lab.close();
  return "socket-lost-while-starting-closes-the-provider";
}

async function scenarioDrainGivesUpOnASilentServer() {
  const timings = { endedMs: 60, learningStartMs: 60, learningStepMs: 120 };
  const finished: string[] = [];
  new SessionDrain(() => finished.push("silent"), timings);
  await delay(100);
  assert(finished.join() === "silent", "a silent server must not hold the socket open");

  const drain = new SessionDrain(() => finished.push("settled"), timings);
  drain.observe({ type: "learning.status", learning: learning("running") });
  await delay(80);
  assert(finished.length < 2, "a running learning job must extend the wait");
  drain.observe({ type: "learning.status", learning: learning("failed") });
  drain.finish();
  assert(finished.join() === "silent,settled", "a settled learning job must finish the wait exactly once");
  return "drain-gives-up-on-a-silent-server";
}

function learning(status: VoiceLearningSummary["status"]): VoiceLearningSummary {
  return { jobId: "job-1", runId: "run-1", status, queuedAt: "2026-01-01T00:00:00.000Z" };
}
