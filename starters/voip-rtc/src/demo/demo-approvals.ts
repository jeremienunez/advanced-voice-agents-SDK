type Decision = "approve" | "reject";

const waiting = new Map<string, (decision: Decision) => void>();

/** Links the scripted call to the decision route, as the server does. */
export function waitForDecision(pendingActionId: string): Promise<Decision> {
  return new Promise((resolve) => waiting.set(pendingActionId, resolve));
}

export function settleDecision(path: string): { status: string } {
  const [id = "", decision] = path.split("/").slice(-2);
  waiting.get(id)?.(decision === "approve" ? "approve" : "reject");
  waiting.delete(id);
  return { status: "ok" };
}
