import {
  buildCommands,
  searchCommands,
} from "../../../src/domain/app/commands.js";
import { modesForView, parseAppMode } from "../../../src/domain/app/mode.js";
import { studioNavItems } from "../../../src/domain/app/studio.js";
import { demoAgents } from "../../../src/demo/demo-agents.js";

const results = [
  scenarioOldAndUnknownAddressesOpenTheLibrary(),
  scenarioSimpleViewHidesBuildingAndSetup(),
  scenarioPaletteCallsReadyAgentsAndResumesDrafts(),
  scenarioPaletteSearchNeedsEveryWordAndIgnoresAccents(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioOldAndUnknownAddressesOpenTheLibrary(): string {
  assert(parseAppMode("rtc") === "rtc", "a known mode must open");
  assert(parseAppMode("command") === "agents", "the former home must open the library");
  assert(parseAppMode("nope") === "agents", "an unknown mode must open the library");
  assert(parseAppMode(null) === "agents", "no mode must open the library");
  return "old-and-unknown-addresses-open-the-library";
}

function scenarioSimpleViewHidesBuildingAndSetup(): string {
  assert(modesForView("simple").join() === "agents,rtc", "simple view is pick and call");
  assert(
    studioNavItems.every((item) => modesForView("complete").includes(item.mode)),
    "complete view must reach every screen",
  );
  return "simple-view-hides-building-and-setup";
}

function scenarioPaletteCallsReadyAgentsAndResumesDrafts(): string {
  const agents = demoAgents();
  const complete = buildCommands({ agents, canBuild: true, navItems: studioNavItems });
  const ready = agents.filter((agent) => agent.canRunRtc).length;
  assert(count(complete, "call") === ready, "every ready agent must be callable");
  assert(
    count(complete, "resume") === agents.length - ready,
    "every other agent must be resumable",
  );

  const simple = buildCommands({ agents, canBuild: false, navItems: [] });
  assert(count(simple, "resume") === 0, "simple view must not resume a build");
  assert(count(simple, "create") === 0, "simple view must not create an agent");
  assert(
    new Set(complete.map((command) => command.id)).size === complete.length,
    "command ids must be unique",
  );
  return "palette-calls-ready-agents-and-resumes-drafts";
}

function scenarioPaletteSearchNeedsEveryWordAndIgnoresAccents(): string {
  const [first] = demoAgents();
  const commands = buildCommands({
    agents: [{ ...first, intent: "Réserver une table", publicAgentName: "Hôte" }],
    canBuild: true,
    navItems: studioNavItems,
  });
  assert(searchCommands(commands, "  ").length === commands.length, "blank keeps all");
  assert(searchCommands(commands, "hote")[0]?.kind === "call", "accents must not matter");
  assert(searchCommands(commands, "call reserver").length === 1, "hints must be searched");
  assert(searchCommands(commands, "call zebra").length === 0, "every word must match");
  assert(
    searchCommands(commands, "setup")[0]?.id === "open-environment",
    "a label match must come first",
  );
  return "palette-search-needs-every-word-and-ignores-accents";
}

function count(commands: Array<{ kind: string }>, kind: string): number {
  return commands.filter((command) => command.kind === kind).length;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(JSON.stringify({ status: "error", error: message }, null, 2));
    process.exit(1);
  }
}
