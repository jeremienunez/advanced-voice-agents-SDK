import {
  createInMemoryPendingActionPort,
  createRealtimeVoiceSession,
  ToolExecutionPolicyEngine,
  type ToolArgumentValidator,
  type VoiceSessionTool,
} from "../../../src/server/index.js";
import { startLab } from "./browser-voice-lab.js";
import {
  assert,
  delay,
  FakeRealtimeProvider,
  waitFor,
} from "./fake-realtime-provider.js";

const unhandled: unknown[] = [];
process.on("unhandledRejection", (error) => unhandled.push(error));

const results = [
  await scenarioApprovalReachesModelAndBrowser(),
  await scenarioPersonApprovesTheArgumentsThatWillRun(),
  await scenarioRefusalReachesModelAndBrowser(),
  await scenarioResolutionIsIgnoredWhenNobodyWaits(),
  await scenarioHangUpDuringToolDoesNotCrash(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));
process.exit(0);

async function scenarioApprovalReachesModelAndBrowser() {
  const { lab, sessionId } = await startAwaitingLab();
  const waiting = lab.client.current.toolCalls[0];
  assert(waiting.confirmation?.pendingActionId === "pending-1", "the browser must know what to approve");
  assert(waiting.confirmation.reason === "Writes to the CRM.", "the browser must know why it is asked");
  assert(lab.provider.submittedResults.length === 0, "the model must not see an undecided call");

  const delivered = await lab.service.resolveToolConfirmation(sessionId, {
    pendingActionId: "pending-1",
    status: "executed",
    result: { scheduled: true },
  });
  assert(delivered, "the live session must accept the decision");
  await waitFor("the browser update", () => {
    return lab.client.current.toolCalls[0].status === "completed";
  });
  assert(lab.client.current.toolCalls.length === 1, "the decision must update the same call");
  assert(!lab.client.current.toolCalls[0].confirmation, "a decided call must stop asking");
  assert(
    JSON.stringify(lab.provider.submittedResults) ===
      JSON.stringify([{ callId: "call-1", result: { scheduled: true } }]),
    `the model must receive the real result, got ${JSON.stringify(lab.provider.submittedResults)}`,
  );
  await lab.close();
  return "approval-reaches-model-and-browser";
}

/** An application validator may add defaults or rewrite values. */
async function scenarioPersonApprovesTheArgumentsThatWillRun() {
  const pendingActions = createInMemoryPendingActionPort({ idFactory: () => "pending-1" });
  const { lab } = await startAwaitingLab({
    pendingActions,
    validateArguments: ({ args }) => ({ ...args, assignee: "sales" }),
  });
  const stored = JSON.stringify((await pendingActions.get?.("pending-1"))?.arguments);
  const shown = JSON.stringify(lab.client.current.toolCalls[0].arguments);
  assert(stored.includes("sales"), `the validator must have added a value, got ${stored}`);
  assert(shown === stored, `shown ${shown}, but ${stored} would run`);
  await lab.close();
  return "person-approves-the-arguments-that-will-run";
}

async function scenarioRefusalReachesModelAndBrowser() {
  const { lab, sessionId } = await startAwaitingLab();
  await lab.service.resolveToolConfirmation(sessionId, {
    pendingActionId: "pending-1",
    status: "rejected",
    reason: "Wrong customer",
  });
  await waitFor("the browser update", () => {
    return lab.client.current.toolCalls[0].status === "failed";
  });
  const submitted = JSON.stringify(lab.provider.submittedResults[0]);
  assert(submitted.includes("rejected"), `the model must learn about the refusal, got ${submitted}`);
  assert(submitted.includes("Wrong customer"), `the model must learn the reason, got ${submitted}`);
  await lab.close();
  return "refusal-reaches-model-and-browser";
}

async function scenarioResolutionIsIgnoredWhenNobodyWaits() {
  const { lab, sessionId } = await startAwaitingLab();
  const decision = { pendingActionId: "pending-1", status: "executed", result: 1 } as const;
  const resolve = lab.service.resolveToolConfirmation.bind(lab.service);
  assert(!await resolve("other-session", decision), "another session must not be touched");
  assert(
    !await resolve(sessionId, { ...decision, pendingActionId: "other" }),
    "an unknown action must be ignored",
  );
  assert(await resolve(sessionId, decision), "the first decision must be delivered");
  assert(!await resolve(sessionId, decision), "a decision must be delivered once");
  assert(lab.provider.submittedResults.length === 1, "the model must receive one result");
  await lab.close();
  return "resolution-is-ignored-when-nobody-waits";
}

async function scenarioHangUpDuringToolDoesNotCrash() {
  const provider = new FakeRealtimeProvider();
  const errors: unknown[] = [];
  const session = createRealtimeVoiceSession(
    { sessionId: "hang-up", channel: "voice" },
    { provider, tools: [slowTool()] },
    { onError: (error) => errors.push(error) },
  );
  await session.start();
  provider.emitFunctionCall("call-slow", "slow_lookup", {});
  await delay(10);
  await session.end("user_hangup");
  await delay(80);
  assert(unhandled.length === 0, `a late tool result must not crash the process: ${String(unhandled[0])}`);
  assert(errors.length === 0, "a hang-up is not a session error");
  assert(provider.submittedResults.length === 0, "no result can reach a closed provider");
  return "hang-up-during-tool-does-not-crash";
}

async function startAwaitingLab(options: {
  pendingActions?: ReturnType<typeof createInMemoryPendingActionPort>;
  validateArguments?: ToolArgumentValidator;
} = {}) {
  const lab = await startLab({}, {}, {
    tools: [followUpTool()],
    toolPolicyEngine: new ToolExecutionPolicyEngine({
      pendingActions: createInMemoryPendingActionPort({ idFactory: () => "pending-1" }),
      ...options,
    }),
  });
  await lab.connect();
  lab.provider.emitFunctionCall("call-1", "schedule_follow_up", { topic: "Contract" });
  await waitFor("the confirmation request", () => {
    return lab.client.current.toolCalls[0]?.status === "awaiting_confirmation";
  });
  const { sessionId } = lab.client.current;
  assert(sessionId, "a started session must have an id");
  return { lab, sessionId };
}

function followUpTool(): VoiceSessionTool {
  return {
    type: "function",
    name: "schedule_follow_up",
    description: "Schedule a follow-up.",
    parameters: { type: "object", properties: { topic: { type: "string" } } },
    policy: {
      sideEffect: "write",
      executionMode: "confirmation",
      confirmationReason: "Writes to the CRM.",
    },
    execute: async () => {
      throw new Error("must not run inside the session before a decision");
    },
  };
}

function slowTool(): VoiceSessionTool {
  return {
    type: "function",
    name: "slow_lookup",
    description: "Look something up slowly.",
    parameters: { type: "object" },
    policy: { sideEffect: "read", executionMode: "automatic" },
    execute: async () => {
      await delay(40);
      return { ok: true };
    },
  };
}
