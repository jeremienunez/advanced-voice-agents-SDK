export interface Point {
  x: number;
  y: number;
}

export type LabelSide = "above" | "below" | "right";

export interface BoardSlot {
  jack: Point;
  /** Where the cord enters the agent's window. */
  dock: Point;
  /** Cord from the jack to the window. */
  path: string;
  label: LabelSide;
}

export interface BoardLayout {
  wide: boolean;
  window: Point & { r: number };
  slots: BoardSlot[];
}

const WIDE_MIN = 640;
const WIDE_SLOTS: Array<{ x: number; y: number; angle: number; label: LabelSide }> = [
  { x: 0.13, y: 0.42, angle: 178, label: "above" },
  { x: 0.18, y: 0.8, angle: 136, label: "above" },
  { x: 0.5, y: 0.94, angle: 90, label: "right" },
  { x: 0.82, y: 0.82, angle: 44, label: "above" },
  { x: 0.87, y: 0.48, angle: 2, label: "above" },
];

/** Places the window and its jacks: around it when there is room, in one
    row under it otherwise. */
export function layoutBoard(width: number, height: number, count: number): BoardLayout {
  const wide = width >= WIDE_MIN && height >= 420 && count === WIDE_SLOTS.length;
  return wide ? wideBoard(width, height) : narrowBoard(width, height, count);
}

function wideBoard(width: number, height: number): BoardLayout {
  const center = { x: width / 2, y: height * 0.47 };
  const r = Math.min(height * 0.355, width * 0.25);
  return {
    wide: true,
    window: { ...center, r },
    slots: WIDE_SLOTS.map(({ angle, label, x, y }) => {
      const jack = { x: x * width, y: y * height };
      const dock = onCircle(center, r, angle);
      const sag = Math.min(76, height * 0.11);
      const path = label === "right"
        ? line(jack, dock)
        : `M${at(jack)} C${jack.x} ${jack.y + sag} ${(jack.x + dock.x) / 2} ${Math.max(jack.y, dock.y) + sag} ${at(dock)}`;
      return { dock, jack, label, path };
    }),
  };
}

function narrowBoard(width: number, height: number, count: number): BoardLayout {
  const rowY = height - 48;
  const r = Math.max(40, Math.min(width * 0.36, (rowY - 58) / 2));
  const center = { x: width / 2, y: r + 10 };
  return {
    wide: false,
    window: { ...center, r },
    slots: Array.from({ length: count }, (_, index) => {
      const spread = count === 1 ? 0 : index / (count - 1) * 2 - 1;
      const angle = 90 - spread * 62;
      const dock = onCircle(center, r, angle);
      const jack = {
        x: width * (index + 0.5) / count,
        y: rowY - Math.abs(spread) * Math.min(26, height * 0.06),
      };
      const reach = (jack.y - dock.y) * 0.5;
      return {
        dock,
        jack,
        label: "below",
        path: `M${at(jack)} C${jack.x} ${jack.y - reach} ${dock.x + (dock.x - center.x) * 0.3} ${dock.y + reach} ${at(dock)}`,
      };
    }),
  };
}

function onCircle(center: Point, r: number, degrees: number): Point {
  const angle = degrees * Math.PI / 180;
  return { x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r };
}

function line(from: Point, to: Point): string {
  return `M${at(from)} L${at(to)}`;
}

function at({ x, y }: Point): string {
  return `${round(x)} ${round(y)}`;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
