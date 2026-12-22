import { corsHeadersFor } from "./cors.js";
import type { StarterRouteContext } from "./types.js";

export function json(
  data: unknown,
  app: Pick<StarterRouteContext, "env">,
  request: Request,
  init: ResponseInit = {},
): Response {
  const headers = new Headers(corsHeadersFor(app.env, request));
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  return Response.json(data, { ...init, headers });
}
