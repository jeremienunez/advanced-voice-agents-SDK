import type { BuilderRequestContext } from "../builder/types.js";
import {
  PendingActionDecisionError,
  type PendingActionDecisionFailure,
} from "../runtime/pending-actions.js";
import { json } from "./json-response.js";
import type { StarterRouteContext } from "./types.js";

const PREFIX = "/builder/runtime/pending-actions/";

const FAILURE_STATUS: Record<PendingActionDecisionFailure, number> = {
  not_found: 404,
  conflict: 409,
  tool_failed: 502,
};

/** Returns null when the request is not a pending-action decision. */
export async function handlePendingActionRoute(
  app: StarterRouteContext,
  request: Request,
  url: URL,
  context: BuilderRequestContext,
): Promise<Response | null> {
  const route = pendingActionRoute(url, request.method);
  if (!route) return null;
  if (!app.runtimePendingActions) {
    return json({ error: "Pending action approval is not configured" }, app, request, {
      status: 404,
    });
  }
  try {
    if (route.action === "approve") {
      const result = await app.runtimePendingActions.approve(route.id, context);
      return json({ status: "executed", result }, app, request);
    }
    const pending = await app.runtimePendingActions.reject(route.id, context);
    return json({ status: "rejected", pendingActionId: pending.id }, app, request);
  } catch (error) {
    if (error instanceof PendingActionDecisionError) {
      return json({ error: error.message }, app, request, {
        status: FAILURE_STATUS[error.failure],
      });
    }
    console.error("[pending-actions] decision failed", error);
    return json({ error: "The decision could not be recorded. Try again." }, app, request, {
      status: 500,
    });
  }
}

function pendingActionRoute(
  url: URL,
  method: string,
): { id: string; action: "approve" | "reject" } | null {
  if (method !== "POST" || !url.pathname.startsWith(PREFIX)) return null;
  const [id, action] = url.pathname.slice(PREFIX.length).split("/");
  if (!id || (action !== "approve" && action !== "reject")) return null;
  return { id: decodePathSegment(id), action };
}

/** A malformed escape is just an id nobody owns. */
function decodePathSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
