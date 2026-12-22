import { useEffect, useRef } from "react";
import type { Clip } from "../../../domain/runtime/track-history.js";
import { CONNECTION_STATE_LABELS, type Connection } from "../../../domain/shared/connection.js";
import type { TrackHistory } from "../../../hooks/useTrackHistory.js";
import { prefersStaticMotion } from "../../../components/scene/scene-motion-policy.js";
import "../styles/CallTracks.css";

/** An hour of tape: calls are cut well before that. */
const TAPE_SECONDS = 3600;

/** The call as an editing table: one track per connection, one clip each time
    it is used. The tape runs to the left and the right edge is now. */
export function CallTracks({
  connections,
  history,
  running,
}: {
  connections: Connection[];
  history: TrackHistory;
  running: boolean;
}) {
  return (
    <ul aria-label="What the agent is using" className={running ? "callTracks running" : "callTracks"}>
      {connections.map((connection) => (
        <li className={`callTrack ${connection.track} ${connection.state}`} key={connection.id}>
          <strong>{connection.label}</strong>
          <div aria-hidden="true" className="callLane">
            <Tape
              clips={history.clips.filter((clip) => clip.connection === connection.id)}
              key={history.startedAt}
              running={running}
              startedAt={history.startedAt}
            />
          </div>
          <small>{connection.detail}</small>
          <span className="srOnly">{CONNECTION_STATE_LABELS[connection.state]}</span>
        </li>
      ))}
    </ul>
  );
}

/** Moves on its own: React only renders when a clip opens or closes. An open
    clip is simply longer than the lane, which cuts it at the right edge. */
function Tape({
  clips,
  running,
  startedAt,
}: {
  clips: Clip[];
  running: boolean;
  startedAt: number | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const motion = useRef<Animation | null>(null);

  useEffect(() => {
    const tape = ref.current;
    if (!tape || startedAt === null) return undefined;
    const animation = tape.animate(
      [{ transform: "none" }, { transform: `translateX(calc(var(--second) * -${TAPE_SECONDS}))` }],
      {
        duration: TAPE_SECONDS * 1000,
        /* without motion the tape still tells the time, one second at a time */
        easing: prefersStaticMotion() ? `steps(${TAPE_SECONDS})` : "linear",
        fill: "both",
      },
    );
    animation.currentTime = performance.now() - startedAt;
    motion.current = animation;
    return () => animation.cancel();
  }, [startedAt]);

  useEffect(() => {
    if (running) motion.current?.play();
    else motion.current?.pause();
  }, [running, startedAt]);

  return (
    <div className="callTape" ref={ref}>
      {clips.map((clip) => (
        <i
          className={clip.waiting ? "waiting" : undefined}
          key={clip.id}
          style={{
            left: `calc(var(--second) * ${clip.from.toFixed(2)})`,
            width: `calc(var(--second) * ${((clip.to ?? TAPE_SECONDS) - clip.from).toFixed(2)})`,
          }}
        />
      ))}
    </div>
  );
}
