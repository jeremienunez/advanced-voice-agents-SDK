import { useCallback, useEffect, useState } from "react";
import type { StudioView } from "../domain/app/mode.js";

const THEME_KEY = "studio_theme";
const VIEW_KEY = "studio_mode";

/** Theme and view, remembered in this browser. */
export function useStudioPreferences() {
  const [dark, setDark] = useState(readTheme);
  const [view, setView] = useState<StudioView>(readView);

  useEffect(() => {
    document.documentElement.classList.toggle("studio-dark", dark);
  }, [dark]);

  const toggleTheme = useCallback(() => {
    setDark((current) => {
      write(THEME_KEY, current ? "light" : "dark");
      return !current;
    });
  }, []);

  const changeView = useCallback((next: StudioView) => {
    write(VIEW_KEY, next === "simple" ? "ui" : "ide");
    setView(next);
  }, []);

  return { changeView, dark, toggleTheme, view };
}

function readTheme(): boolean {
  const stored = read(THEME_KEY);
  if (stored) return stored === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readView(): StudioView {
  return read(VIEW_KEY) === "ui" ? "simple" : "complete";
}

/* storage throws in private or sandboxed frames: preferences are optional */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered */
  }
}
