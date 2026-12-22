import { useEffect, useState } from "react";
import { recordActivity, type Clip } from "../domain/runtime/track-history.js";
import type { Connection } from "../domain/shared/connection.js";

export interface TrackHistory {
  clips: Clip[];
  /** performance.now() when the call began, or null before the first one. */
  startedAt: number | null;
}

const EMPTY: TrackHistory = { clips: [], startedAt: null };

/** Remembers who was active and when, from the start of the call. The last
    call stays on the tracks until the next one begins. */
export function useTrackHistory(connections: Connection[], active: boolean): TrackHistory {
  const [history, setHistory] = useState(EMPTY);

  useEffect(() => {
    if (active) setHistory({ clips: [], startedAt: performance.now() });
  }, [active]);

  useEffect(() => {
    setHistory((current) => {
      if (current.startedAt === null) return current;
      const now = (performance.now() - current.startedAt) / 1000;
      const clips = recordActivity(current.clips, active ? connections : [], now);
      return clips === current.clips ? current : { ...current, clips };
    });
  }, [active, connections]);

  return history;
}
