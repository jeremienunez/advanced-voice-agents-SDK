import type { WsData } from "../adapters/bun/voice-socket-adapter.js";
import { publicProviderConfig } from "../providers/catalog.js";
import { resolveClientIp } from "./client-ip.js";
import { corsHeadersFor } from "./cors.js";
import { readBodyString, readDraftId } from "./draft-id.js";
import { accessGuard, originGuard } from "./guards.js";
import { json } from "./json-response.js";
import { handlePendingActionRoute } from "./pending-action-routes.js";
import { requireOwnedDraft } from "../builder/state/draft-ownership.js";
import { activeAgentScopeFromContext } from "../builder/state/active-agent-assignment.js";
import { a2aAgentCardResponse, handleA2ARoute } from "./a2a-routes.js";
import { handleMcpRoute } from "./mcp-routes.js";
import type { BuilderRequestContext } from "../builder/types.js";
import type { StarterRouteContext } from "./types.js";

export function createFetchHandler(app: StarterRouteContext) {
  return async (request: Request, server: Bun.Server<WsData>) => {
    const url = new URL(request.url);
    const originFailure = originGuard(app.env, request);
    if (originFailure) return originFailure;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeadersFor(app.env, request),
      });
    }

    if (url.pathname === "/health") return healthResponse(app, request);
    if (url.pathname === "/config") return configResponse(app, request);
    if (url.pathname === "/.well-known/agent-card.json") {
      return a2aAgentCardResponse(app, request);
    }

    const access = await accessGuard(
      app.env,
      app.authTicketVerifier,
      request,
      url,
    );
    if (access.response) return access.response;

    if (url.pathname.startsWith("/builder/")) {
      return handleBuilderRoute(app, request, url, {
        identity: access.identity,
        clientIp: resolveClientIp(request, server),
      });
    }

    if (url.pathname === "/a2a" || url.pathname.startsWith("/a2a/")) {
      return handleA2ARoute(app, request, url, {
        identity: access.identity,
        clientIp: resolveClientIp(request, server),
      });
    }

    if (url.pathname === "/mcp") {
      return handleMcpRoute(app, request, url, {
        identity: access.identity,
        clientIp: resolveClientIp(request, server),
      });
    }

    if (url.pathname === "/voice/ws") {
      if (!access.identity) return new Response("Unauthorized", { status: 401 });
      const upgraded = server.upgrade(request, {
        data: {
          user: access.identity,
        },
      });
      if (upgraded) return;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    return new Response("Not found", { status: 404 });
  };
}

function healthResponse(
  app: StarterRouteContext,
  request: Request,
): Response {
  return json(
    {
      status: "ok",
      activeSessions: app.voiceService.activeSessionCount,
      timestamp: new Date().toISOString(),
    },
    app,
    request,
  );
}

function configResponse(
  app: StarterRouteContext,
  request: Request,
): Response {
  return json(
    {
      wsUrl: `ws://${app.env.publicHost}:${app.env.port}/voice/ws?tenantId=local&userId=demo`,
      defaultProviderId: app.defaultProviderId,
      provider: app.defaultProviderId,
      browserAudio: {
        encoding: "pcm16",
        sampleRate: app.env.browserSampleRate,
        channels: 1,
      },
      providers: app.providerCatalog.map(publicProviderConfig),
    },
    app,
    request,
  );
}

async function handleBuilderRoute(
  app: StarterRouteContext,
  request: Request,
  url: URL,
  context: BuilderRequestContext,
): Promise<Response> {
  const decision = await handlePendingActionRoute(app, request, url, context);
  if (decision) return decision;

  try {
    const learning = await handleLearningRoute(app, request, url, context);
    if (learning) return learning;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Builder request failed";
    return json({ error: message }, app, request, { status: 400 });
  }

  const { response } = await app.builderService.handle(request, url, context);
  return response ?? new Response("Not found", { status: 404 });
}

async function handleLearningRoute(
  app: StarterRouteContext,
  request: Request,
  url: URL,
  context: BuilderRequestContext,
): Promise<Response | null> {
  if (url.pathname === "/builder/agents/rollback" && request.method === "POST") {
    const draftId = readDraftId(await request.json());
    if (!draftId) throw new Error("draftId is required");
    requireOwnedDraft(draftId, context);
    return json(
      await app.learningService.rollback(draftId, activeAgentScopeFromContext(context)),
      app,
      request,
    );
  }
  if (url.pathname === "/builder/agents/approve-infra-evolution" && request.method === "POST") {
    const body = await request.json();
    const draftId = readDraftId(body);
    const pendingId = readBodyString(body, "pendingId");
    if (!draftId) throw new Error("draftId is required");
    if (!pendingId) throw new Error("pendingId is required");
    requireOwnedDraft(draftId, context);
    return json(
      await app.learningService.approveInfraEvolution(
        draftId,
        pendingId,
        activeAgentScopeFromContext(context),
      ),
      app,
      request,
    );
  }
  return null;
}
