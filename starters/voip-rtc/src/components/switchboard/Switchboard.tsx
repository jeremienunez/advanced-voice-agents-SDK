import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { BoardLine } from "../../domain/shared/board-line.js";
import { layoutBoard, type BoardSlot } from "./board-layout.js";
import { Cord } from "./Cord.js";
import "./styles/Switchboard.css";

const STATE_LABELS: Record<BoardLine["state"], string> = {
  open: "not connected",
  plugged: "connected",
  live: "in use",
  waiting: "waiting for you",
};

/** The agent in its window, with one cord to everything it relies on. */
export function Switchboard({
  children,
  label,
  lines,
  onSelect,
}: {
  /** What stands in the window. */
  children: ReactNode;
  label: string;
  lines: BoardLine[];
  onSelect?: (id: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const observer = new ResizeObserver(() => {
      setSize({ width: host.clientWidth, height: host.clientHeight });
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(
    () => size.width > 0 ? layoutBoard(size.width, size.height, lines.length) : null,
    [lines.length, size],
  );
  const pane = layout?.window;

  return (
    <div className={layout?.wide ? "switchboard wide" : "switchboard"} ref={hostRef}>
      <div
        className="boardWindow"
        style={pane
          ? { height: pane.r * 2, left: pane.x - pane.r, top: pane.y - pane.r, width: pane.r * 2 }
          : { visibility: "hidden" }}
      >
        {children}
      </div>
      {layout && pane ? (
        <>
          <svg aria-hidden="true" className="boardCords" height={size.height} width={size.width}>
            {/* the shared hologram canvas is square: hide what leaves the round window */}
            <path className="boardMat" d={mat(pane.x, pane.y, pane.r)} fillRule="evenodd" />
            <circle className="boardRim" cx={pane.x} cy={pane.y} r={pane.r} />
            <circle className="boardRim outer" cx={pane.x} cy={pane.y} r={pane.r + (layout.wide ? 14 : 9)} />
            {lines.map((line, index) => (
              <Cord key={line.id} line={line} slot={layout.slots[index]} small={!layout.wide} />
            ))}
          </svg>
          <ul aria-label={label} className="boardLines">
            {lines.map((line, index) => (
              <li
                className={`${layout.slots[index].label} ${line.state}`}
                key={line.id}
                style={place(layout.slots[index], size.width / lines.length)}
              >
                {onSelect ? (
                  <button
                    aria-current={line.current ? "step" : undefined}
                    disabled={line.disabled}
                    onClick={() => onSelect(line.id)}
                    type="button"
                  >
                    <LineText line={line} />
                  </button>
                ) : (
                  <div><LineText line={line} /></div>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

function LineText({ line }: { line: BoardLine }) {
  return (
    <>
      <strong>{line.label}</strong>
      <small>{line.detail}</small>
      <span className="srOnly">{STATE_LABELS[line.state]}</span>
    </>
  );
}

function place(slot: BoardSlot, column: number) {
  const { x, y } = slot.jack;
  if (slot.label === "right") return { left: x, top: y };
  return slot.label === "above"
    ? { left: x, top: y }
    : { left: x, top: y, width: Math.min(column, 120) };
}

function mat(x: number, y: number, r: number): string {
  const edge = r + 2;
  return `M${x - edge} ${y - edge}h${edge * 2}v${edge * 2}h${-edge * 2}z` +
    `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
}
