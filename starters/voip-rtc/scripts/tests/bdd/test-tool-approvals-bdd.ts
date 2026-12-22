import type { ToolCallEntry } from "@voiceagentsdk/core/client/browser";
import {
  toolApprovalViews,
  type ToolApproval,
  type ToolApprovalDecision,
} from "../../../src/domain/runtime/tool-approvals.js";
import { assert } from "../shared/assertions.js";

const NOW = Date.parse("2026-06-01T10:00:00.000Z");

const results = [
  scenarioOnlyCallsWaitingForAPersonAreListed(),
  scenarioEveryArgumentIsReadableBeforeDeciding(),
  scenarioDeadlineClosesTheDecision(),
  scenarioSentDecisionCannotBeSentTwice(),
  scenarioFailedDecisionStaysUntilRead(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioOnlyCallsWaitingForAPersonAreListed(): string {
  const views = toolApprovalViews(
    [
      waitingCall("a"),
      { ...waitingCall("b"), status: "completed" },
      { ...waitingCall("c"), confirmation: undefined },
    ],
    {},
    NOW,
  );
  assert(views.length === 1, "only a call with an open confirmation is listed");
  assert(views[0]?.approval.id === "pending-a", "the pending action id is decided on");
  assert(views[0]?.canDecide === true, "an open call can be decided");
  return "only-calls-waiting-for-a-person-are-listed";
}

function scenarioEveryArgumentIsReadableBeforeDeciding(): string {
  const [view] = toolApprovalViews(
    [{
      ...waitingCall("a"),
      arguments: { topic: "Send the plan", guests: 4, tags: ["vip"], note: "x".repeat(500) },
    }],
    {},
    NOW,
  );
  const shown = Object.fromEntries(
    (view?.approval.arguments ?? []).map((item) => [item.name, item.value]),
  );
  assert(shown.topic === "Send the plan", "text is shown without quotes");
  assert(shown.guests === "4", "numbers are shown");
  assert(shown.tags === '["vip"]', "nested values are shown as JSON");
  assert(shown.note?.endsWith("…"), "a cut value must look cut");
  return "every-argument-is-readable-before-deciding";
}

function scenarioDeadlineClosesTheDecision(): string {
  const call = waitingCall("a", "2026-06-01T10:00:30.000Z");
  const [open] = toolApprovalViews([call], {}, NOW);
  assert(open?.remainingMs === 30_000 && open.canDecide, "30 seconds are left");
  const [closed] = toolApprovalViews([call], {}, NOW + 31_000);
  assert(closed?.remainingMs === 0, "the countdown stops at zero");
  assert(closed?.canDecide === false, "an expired request cannot be approved");
  return "deadline-closes-the-decision";
}

function scenarioSentDecisionCannotBeSentTwice(): string {
  const approval = approvalOf("a");
  const sending = toolApprovalViews(
    [waitingCall("a")],
    byId({ status: "sending", approval }),
    NOW,
  );
  assert(sending[0]?.isSending === true, "the card shows that the answer is on its way");
  const settled = toolApprovalViews(
    [waitingCall("a")],
    byId({ status: "settled", approval }),
    NOW,
  );
  assert(settled.length === 0, "a recorded decision leaves the screen");
  return "sent-decision-cannot-be-sent-twice";
}

function scenarioFailedDecisionStaysUntilRead(): string {
  const decisions = byId({
    status: "failed",
    approval: approvalOf("a"),
    error: "The tool failed",
  });
  const [retry] = toolApprovalViews([waitingCall("a")], decisions, NOW);
  assert(retry?.canDecide === true, "a call still waiting can be tried again");

  const [closed] = toolApprovalViews(
    [{ ...waitingCall("a"), status: "failed" }],
    decisions,
    NOW,
  );
  assert(closed?.error === "The tool failed", "the reason stays on screen");
  assert(closed?.canDecide === false, "a closed call cannot be decided again");
  return "failed-decision-stays-until-read";
}

function byId(decision: ToolApprovalDecision): Record<string, ToolApprovalDecision> {
  return { [decision.approval.id]: decision };
}

function approvalOf(id: string): ToolApproval {
  const [view] = toolApprovalViews([waitingCall(id)], {}, NOW);
  if (!view) throw new Error("the call must be waiting");
  return view.approval;
}

function waitingCall(id: string, expiresAt?: string): ToolCallEntry {
  return {
    id,
    name: "schedule_follow_up",
    arguments: { topic: "Send the plan" },
    status: "awaiting_confirmation",
    confirmation: { pendingActionId: `pending-${id}`, expiresAt },
    timestamp: NOW,
  } as ToolCallEntry;
}
