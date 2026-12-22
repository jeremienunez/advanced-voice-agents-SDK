import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_BUILDER_URL } from "./api/constants.js";
import { CommandPalette } from "./components/layout/CommandPalette.js";
import { StudioShell } from "./components/layout/StudioShell.js";
import { buildCommands, type StudioCommand } from "./domain/app/commands.js";
import { modesForView, parseAppMode, type AppMode } from "./domain/app/mode.js";
import { studioNavItems } from "./domain/app/studio.js";
import type {
  AgentBuildDraft,
  CompiledAgentSummary,
} from "./domain/builder/types.js";
import { isCallActive } from "./domain/runtime/call-status.js";
import { formatDuration } from "./domain/shared/formatters.js";
import { AgentLibrary } from "./features/agent-bank/AgentLibrary.js";
import { BuilderLab } from "./features/builder/BuilderLab.js";
import { SetupPage } from "./features/onboarding/SetupPage.js";
import { CallScreen } from "./features/rtc/CallScreen.js";
import { useAgentBank } from "./hooks/useAgentBank.js";
import { useBuilderSessionRestore } from "./hooks/useBuilderSessionRestore.js";
import { useRtcLab } from "./hooks/useRtcLab.js";
import { useStudioPreferences } from "./hooks/useStudioPreferences.js";

const apiBase = import.meta.env.VITE_BUILDER_API_URL ?? DEFAULT_BUILDER_URL;

export function App() {
  const { changeView, dark, toggleTheme, view } = useStudioPreferences();
  const [mode, setMode] = useState<AppMode>(() => {
    return parseAppMode(new URLSearchParams(window.location.search).get("mode"));
  });
  const [compiledAgent, setCompiledAgent] =
    useState<CompiledAgentSummary | null>(null);
  const [restoredDraft, setRestoredDraft] = useState<AgentBuildDraft | null>(null);
  const [bankRefreshKey, setBankRefreshKey] = useState(0);
  /* a new key is a new, empty build */
  const [buildKey, setBuildKey] = useState(0);
  const [builderOpened, setBuilderOpened] = useState(mode === "builder");
  const [paletteOpen, setPaletteOpen] = useState(false);

  /* both live here so a call and an unfinished build survive navigation */
  const [agentChoice, setAgentChoice] = useState(0);
  const call = useRtcLab(compiledAgent, agentChoice);

  const allowed = modesForView(view);
  const shown = allowed.includes(mode) ? mode : "agents";
  const canBuild = view === "complete";
  const navItems = useMemo(
    () => studioNavItems.filter((item) => modesForView(view).includes(item.mode)),
    [view],
  );

  const open = useCallback((next: AppMode) => {
    setMode(next);
    if (next === "builder") setBuilderOpened(true);
    /* the builder may have saved a draft since the last visit */
    if (next === "agents") setBankRefreshKey((current) => current + 1);
  }, []);
  const openSetup = useCallback(() => open("environment"), [open]);
  const togglePalette = useCallback(() => {
    setPaletteOpen((current) => !current);
    setBankRefreshKey((current) => current + 1);
  }, []);
  const createAgent = useCallback(() => {
    setBuildKey((current) => current + 1);
    open("builder");
  }, [open]);
  const resumeBuild = useCallback((draft: AgentBuildDraft) => {
    setBuildKey((current) => current + 1);
    setRestoredDraft(draft);
    open("builder");
  }, [open]);
  const consumeRestoredDraft = useCallback(() => setRestoredDraft(null), []);
  const { client } = call;
  const loadAgent = useCallback((artifact: CompiledAgentSummary) => {
    if (isCallActive(client.current.state)) client.disconnect();
    if (artifact.draftId !== compiledAgent?.draftId) setAgentChoice((current) => current + 1);
    setCompiledAgent(artifact);
    setBankRefreshKey((current) => current + 1);
    open("rtc");
  }, [client, compiledAgent, open]);

  const bank = useAgentBank({
    apiBase,
    onLoadRtc: loadAgent,
    onResumeBuilder: resumeBuild,
    refreshKey: bankRefreshKey,
  });
  useBuilderSessionRestore({ apiBase, onCompiled: setCompiledAgent });

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("mode") === shown) return;
    url.searchParams.set("mode", shown);
    try {
      window.history.replaceState(null, "", url);
    } catch {
      /* sandboxed frames refuse it: the address is a convenience */
    }
  }, [shown]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      togglePalette();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePalette]);

  const runCommand = (command: StudioCommand) => {
    switch (command.kind) {
      case "open":
        return open(command.mode);
      case "call":
        return void bank.loadInRtc(command.agent);
      case "resume":
        return void bank.resumeDraft(command.agent);
      case "create":
        return createAgent();
      case "theme":
        return toggleTheme();
    }
  };

  return (
    <StudioShell
      callLabel={call.isActive ? formatDuration(call.snapshot.durationMs) : null}
      dark={dark}
      mode={shown}
      navItems={navItems}
      onModeChange={open}
      onOpenPalette={togglePalette}
      onToggleTheme={toggleTheme}
      onViewChange={changeView}
      view={view}
    >
      {shown === "agents" ? (
        <AgentLibrary
          bank={bank}
          canBuild={canBuild}
          onCreateAgent={createAgent}
          onOpenSetup={openSetup}
        />
      ) : null}
      {builderOpened ? (
        <div className="studioPane" hidden={shown !== "builder"}>
          <BuilderLab
            apiBase={apiBase}
            key={buildKey}
            onCompiled={loadAgent}
            onOpenSetup={openSetup}
            onRestoredDraftConsumed={consumeRestoredDraft}
            restoredDraft={restoredDraft}
          />
        </div>
      ) : null}
      {shown === "rtc" ? (
        <CallScreen
          agent={compiledAgent}
          call={call}
          onChooseAgent={() => open("agents")}
          onOpenSetup={canBuild ? openSetup : null}
          showTechnical={canBuild}
        />
      ) : null}
      {shown === "environment" ? <SetupPage apiBase={apiBase} /> : null}

      {paletteOpen ? (
        <CommandPalette
          commands={buildCommands({ agents: bank.agents, canBuild, navItems })}
          onClose={() => setPaletteOpen(false)}
          onRun={runCommand}
        />
      ) : null}
    </StudioShell>
  );
}
