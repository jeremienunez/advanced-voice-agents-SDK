import type { BoardLine } from "../../domain/shared/board-line.js";
import type { BoardSlot, Point } from "./board-layout.js";

export function Cord({ line, slot, small }: { line: BoardLine; slot: BoardSlot; small: boolean }) {
  const scale = small ? 0.68 : 1;
  const open = line.state === "open";
  const { path } = slot;
  return (
    <g className={`cord ${line.cord} ${line.state}`}>
      {open ? null : (
        <>
          <path className="cordShadow" d={path} strokeWidth={13 * scale} />
          <path className="cordLine" d={path} key="plugged" pathLength={1} strokeWidth={9 * scale} />
          <path className="cordSignal" d={path} strokeWidth={3 * scale} />
        </>
      )}
      <Jack at={slot.jack} filled={!open} scale={scale} />
      <Jack at={slot.dock} filled={!open} scale={scale * 0.9} />
    </g>
  );
}

function Jack({ at, filled, scale }: { at: Point; filled: boolean; scale: number }) {
  return (
    <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
      <circle className="jackHole" r={24} />
      <circle className="jackBrass" r={18} />
      <circle className="jackShine" cx={-3} cy={-4} r={11} />
      <circle className={filled ? "jackPlug" : "jackHole"} r={9.5} />
    </g>
  );
}
