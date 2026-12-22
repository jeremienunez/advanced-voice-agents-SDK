import type { AgentBuildDraft } from "@voiceagentsdk/core/sdk";
import { rmSync } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defaultToolRegistry } from "../../../server/builder/catalog.js";
import { compileToolDefinitions } from "../../../server/builder/domain/tooling/compile.js";
import { createToolBuildPlan } from "../../../server/builder/domain/tooling/contracts.js";
import {
  validatedToolPlan,
  validateToolBuildPlan,
} from "../../../server/builder/domain/tooling/validation.js";
import { actionToolRegistryAdapter } from "../../../server/runtime/tools/action-tool-registry.js";
import { agentDraft } from "../fixtures/solid-seams/fixtures.js";

export interface ManagedStarter {
  url: string;
  stop: () => Promise<void>;
}

/** Starts the starter server against a throwaway state folder that holds one
    compiled agent, so a run neither needs nor touches the developer's drafts. */
export async function startManagedStarter(input: {
  port?: number;
  env?: Record<string, string>;
} = {}): Promise<ManagedStarter> {
  const port = input.port ?? (await findFreePort());
  const url = `http://127.0.0.1:${port}`;
  const cwd = await mkdtemp(join(tmpdir(), "voice-starter-"));
  await seedCompiledAgent(cwd);

  const server = Bun.spawn(
    ["bun", new URL("../../../server/index.ts", import.meta.url).pathname],
    {
      cwd,
      stdout: "inherit",
      stderr: "inherit",
      env: {
        ...process.env,
        AGENT_LEARNING_PROFILE: "auto_apply_prompt_safe",
        RTC_E2E_FAKE_PROVIDER: "1",
        VOICE_SERVER_PORT: String(port),
        ...input.env,
      },
    },
  );
  const discard = () => {
    server.kill();
    rmSync(cwd, { recursive: true, force: true });
  };
  // A failing test may exit without calling stop().
  process.once("exit", discard);
  const stop = async () => {
    server.kill();
    await server.exited;
    discard();
    process.off("exit", discard);
  };

  try {
    await Promise.race([
      waitForHealth(url),
      server.exited.then((code) => {
        throw new Error(`Managed starter exited before healthcheck: ${code}`);
      }),
    ]);
  } catch (error) {
    await stop();
    throw error;
  }
  return { url, stop };
}

export async function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" ? address?.port : undefined;
      server.close(() => {
        if (port) resolve(port);
        else reject(new Error("Unable to allocate a free port"));
      });
    });
  });
}

async function seedCompiledAgent(cwd: string): Promise<void> {
  const draft = compiledAgentWith(["schedule_follow_up"]);
  const stateDir = join(cwd, ".builder-state");
  await mkdir(stateDir);
  await writeFile(join(stateDir, "drafts.json"), JSON.stringify([draft]));
  await writeFile(
    join(stateDir, "session.json"),
    JSON.stringify({ activeDraftId: draft.id, updatedAt: draft.updatedAt }),
  );
}

/** Goes through the builder's own planning, validation and compile steps, so
    the seeded tools are the ones a real build would produce. */
function compiledAgentWith(selectedTools: string[]): AgentBuildDraft {
  const draft: AgentBuildDraft = {
    ...agentDraft("draft_managed_starter"),
    toolRegistry: defaultToolRegistry,
    selectedTools,
  };
  if (!draft.compiled) throw new Error("The fixture draft must be compiled");

  const plan = createToolBuildPlan(draft, selectedTools);
  const report = validateToolBuildPlan(
    draft,
    plan,
    new Set(),
    new Set(actionToolRegistryAdapter.availableHandlerRefs()),
  );
  if (report.status !== "valid") throw new Error(JSON.stringify(report.issues));

  draft.compiled = {
    ...draft.compiled,
    toolRegistry: defaultToolRegistry,
    selectedTools,
    sdkDefinition: {
      ...draft.compiled.sdkDefinition,
      tools: compileToolDefinitions(validatedToolPlan(plan, report)),
    },
  };
  return draft;
}

async function waitForHealth(url: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`${url}/health`)).ok) return;
    } catch {
      // Retry until the isolated server is ready.
    }
    await Bun.sleep(250);
  }
  throw new Error(`Server did not become healthy: ${url}`);
}
