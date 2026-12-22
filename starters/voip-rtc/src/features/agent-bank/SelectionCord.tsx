import { useEffect, useState, type RefObject } from "react";

/** The cord from the selected line to the agent's window. Measured from the
    page, since both ends move with the list and the sticky panel. */
export function SelectionCord({
  hostRef,
  selectedId,
}: {
  hostRef: RefObject<HTMLElement | null>;
  selectedId: string;
}) {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const measure = () => setPath(cordBetween(host));
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    /* the board places its window one frame after mount */
    const frame = requestAnimationFrame(() => requestAnimationFrame(measure));
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, { capture: true });
    };
  }, [hostRef, selectedId]);

  if (!path) return null;
  return (
    <svg aria-hidden="true" className="selectionCord">
      <path className="selectionShadow" d={path} />
      <path className="selectionLine" d={path} key={selectedId} pathLength={1} />
    </svg>
  );
}

function cordBetween(host: HTMLElement): string | null {
  const jack = host.querySelector('.agentRow[aria-pressed="true"] .rowJack');
  const pane = host.querySelector(".agentSheet .boardWindow");
  if (!jack || !pane) return null;
  const origin = host.getBoundingClientRect();
  const from = jack.getBoundingClientRect();
  const to = pane.getBoundingClientRect();
  if (to.left < from.right) return null; /* stacked: nothing to link */
  const x = from.left + from.width / 2 - origin.left;
  const y = from.top + from.height / 2 - origin.top;
  const endX = to.left - origin.left;
  const endY = to.top + to.height / 2 - origin.top;
  const sag = 60 + Math.abs(endY - y) * 0.12;
  return `M${x} ${y} C${x + 50} ${y + sag} ${endX - 90} ${endY + sag} ${endX} ${endY}`;
}
