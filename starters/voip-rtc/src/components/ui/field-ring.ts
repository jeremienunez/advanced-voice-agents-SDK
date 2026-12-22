/** One ring for a whole form. It leaves the field you were in and reaches the
    next one: the edge in front goes first, the one behind catches up. */

const FIELD = "input, select, textarea";
const GAP = 4;
/* a focus this close to a press was caused by it */
const PRESS_WINDOW_MS = 400;

export function trackFieldRing(form: HTMLElement, ring: HTMLElement): () => void {
  let current: HTMLElement | null = null;
  let press: { x: number; y: number; at: number } | null = null;
  let placed = "";

  const place = (field: HTMLElement, from: HTMLElement | null) => {
    const outer = form.getBoundingClientRect();
    const box = field.getBoundingClientRect();
    const inset = [
      box.top - outer.top + form.scrollTop - GAP,
      outer.right - box.right - GAP,
      outer.bottom - box.bottom - form.scrollTop - GAP,
      box.left - outer.left - GAP,
    ].map((side) => `${side}px`).join(" ");
    /* already there: leave the movement under way alone */
    if (inset === placed) return;
    placed = inset;
    const down = from !== null && box.top >= from.getBoundingClientRect().top;
    ring.dataset.move = from === null ? "" : down ? "down" : "up";
    ring.style.inset = inset;
  };

  const onPress = (event: PointerEvent) => {
    press = { x: event.clientX, y: event.clientY, at: performance.now() };
  };

  const onFocus = (event: FocusEvent) => {
    const field = event.target as HTMLElement;
    if (!field.matches(FIELD)) return leave();
    place(field, current);
    const first = current === null;
    if (current) observer.unobserve(current);
    current = field;
    observer.observe(field);
    ring.dataset.on = "";
    if (first && press && performance.now() - press.at < PRESS_WINDOW_MS) openFrom(ring, press);
  };

  const leave = () => {
    if (current) observer.unobserve(current);
    current = null;
    delete ring.dataset.on;
  };

  const onBlur = (event: FocusEvent) => {
    if (!(event.relatedTarget instanceof Node) || !form.contains(event.relatedTarget)) leave();
  };

  /* a message or a longer text moves the fields under the ring, and a text
     area can be resized by hand */
  const observer = new ResizeObserver(() => {
    if (current) place(current, null);
  });
  observer.observe(form);
  window.addEventListener("pointerdown", onPress, true);
  form.addEventListener("focusin", onFocus);
  form.addEventListener("focusout", onBlur);
  return () => {
    observer.disconnect();
    window.removeEventListener("pointerdown", onPress, true);
    form.removeEventListener("focusin", onFocus);
    form.removeEventListener("focusout", onBlur);
  };
}

/** The first ring opens from the point that was pressed. */
function openFrom(ring: HTMLElement, press: { x: number; y: number }): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = ring.getBoundingClientRect();
  const at = `${press.x - box.left}px ${press.y - box.top}px`;
  ring.animate(
    [
      { clipPath: `circle(0px at ${at})` },
      { clipPath: `circle(${Math.hypot(box.width, box.height)}px at ${at})` },
    ],
    { duration: 300, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" },
  );
}
