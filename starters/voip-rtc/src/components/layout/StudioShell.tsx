import type { ReactNode } from "react";
import type { AppMode, StudioView } from "../../domain/app/mode.js";
import type { StudioNavItem } from "../../domain/app/studio.js";
import { Button } from "../ui/Button.js";
import { Icon, type IconName } from "../ui/Icon.js";
import { Segmented } from "../ui/Segmented.js";
import { SceneLayer } from "../scene/SceneLayer.js";

const NAV_ICONS: Record<AppMode, IconName> = {
  agents: "agents",
  builder: "build",
  rtc: "call",
  environment: "setup",
};

export function StudioShell({
  callLabel,
  children,
  dark,
  mode,
  navItems,
  onModeChange,
  onOpenPalette,
  onToggleTheme,
  onViewChange,
  view,
}: {
  /** Elapsed time of the call in progress, or null. */
  callLabel: string | null;
  children: ReactNode;
  dark: boolean;
  mode: AppMode;
  navItems: StudioNavItem[];
  onModeChange: (mode: AppMode) => void;
  onOpenPalette: () => void;
  onToggleTheme: () => void;
  onViewChange: (view: StudioView) => void;
  view: StudioView;
}) {
  return (
    <div className="studioShell">
      <SceneLayer mode={mode} />
      <aside className="studioRail">
        <div className="studioBrand">
          <span className="studioMark" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
          <span>Voice Agent Studio</span>
        </div>

        <button className="studioSearch" onClick={onOpenPalette} type="button">
          <Icon name="search" size={16} />
          <span>Search</span>
          <kbd>⌘K</kbd>
        </button>

        <nav className="studioNav" aria-label="Studio">
          {navItems.map((item) => (
            <button
              aria-current={item.mode === mode ? "page" : undefined}
              key={item.mode}
              onClick={() => onModeChange(item.mode)}
              title={item.description}
              type="button"
            >
              <Icon name={NAV_ICONS[item.mode]} />
              <span>{item.label}</span>
              {item.mode === "rtc" && callLabel ? (
                <small className="studioLive">{callLabel}</small>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="studioRailFoot">
          <Segmented
            label="Studio view"
            onValueChange={onViewChange}
            options={[
              { value: "simple", label: "Simple" },
              { value: "complete", label: "Complete" },
            ]}
            value={view}
          />
          <Button
            aria-label={dark ? "Use the light theme" : "Use the dark theme"}
            icon={dark ? "sun" : "moon"}
            onClick={onToggleTheme}
            variant="ghost"
          />
        </div>
      </aside>

      <main className="studioContent" id={`panel-${mode}`}>
        {children}
      </main>
    </div>
  );
}
