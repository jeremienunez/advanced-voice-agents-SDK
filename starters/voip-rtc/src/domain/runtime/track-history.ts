import type { Connection } from "../shared/connection.js";

/** One stretch of activity on a connection, in seconds since the call began. */
export interface Clip {
  id: string;
  connection: string;
  from: number;
  /** null while it is still going on. */
  to: number | null;
  waiting: boolean;
}

/** Shorter than this, a clip would only flicker. */
const SHORTEST_CLIP = 0.4;

/** Close what stopped and open what started. Returns the same array when
    nothing changed, so a repeated snapshot costs no render. */
export function recordActivity(clips: Clip[], connections: Connection[], now: number): Clip[] {
  let changed = false;
  const next = clips.map((clip) => {
    if (clip.to !== null) return clip;
    const connection = connections.find((item) => item.id === clip.connection);
    if (connection && isActive(connection) && (connection.state === "waiting") === clip.waiting) return clip;
    changed = true;
    return { ...clip, to: Math.max(now, clip.from + SHORTEST_CLIP) };
  });
  for (const connection of connections) {
    if (!isActive(connection)) continue;
    if (next.some((clip) => clip.connection === connection.id && clip.to === null)) continue;
    changed = true;
    next.push({
      id: `${connection.id}-${next.length}`,
      connection: connection.id,
      from: now,
      to: null,
      waiting: connection.state === "waiting",
    });
  }
  return changed ? next : clips;
}

function isActive(connection: Connection): boolean {
  return connection.state === "live" || connection.state === "waiting";
}
