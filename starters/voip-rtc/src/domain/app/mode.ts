export type AppMode = "agents" | "builder" | "rtc" | "environment";

/** "simple" keeps what a non-developer needs: pick an agent and call it. */
export type StudioView = "simple" | "complete";

export const defaultAppMode: AppMode = "agents";

const MODES: readonly AppMode[] = ["agents", "builder", "rtc", "environment"];
const SIMPLE_MODES: readonly AppMode[] = ["agents", "rtc"];

/** Reads ?mode=; the former "command" screen now lives in the library. */
export function parseAppMode(value: string | null): AppMode {
  return MODES.find((mode) => mode === value) ?? defaultAppMode;
}

export function modesForView(view: StudioView): readonly AppMode[] {
  return view === "simple" ? SIMPLE_MODES : MODES;
}
