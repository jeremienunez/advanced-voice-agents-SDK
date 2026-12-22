import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright-core";
import { findFreePort, startManagedStarter } from "../shared/managed-starter.js";

/** Drives the production bundle in a real browser against a real starter
    server; only the realtime model is simulated. */
const starterRoot = new URL("../../../", import.meta.url).pathname;
const bundleDir = await mkdtemp(join(tmpdir(), "voice-starter-bundle-"));
const serverPort = await findFreePort();
const cleanups: Array<() => unknown> = [
  () => rm(bundleDir, { recursive: true, force: true }),
];

try {
  await buildBundle();
  const site = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (request) => {
      const { pathname } = new URL(request.url);
      return new Response(
        Bun.file(join(bundleDir, pathname === "/" ? "index.html" : pathname)),
      );
    },
  });
  cleanups.push(() => site.stop(true));
  const siteUrl = `http://127.0.0.1:${site.port}`;

  const starter = await startManagedStarter({
    port: serverPort,
    env: { VOICE_ALLOWED_ORIGINS: siteUrl },
  });
  cleanups.push(starter.stop);

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
  });
  cleanups.push(() => browser.close());

  const results = [
    await scenarioEveryModeRenders(browser, siteUrl),
    await scenarioIncompleteFormShowsWhatIsMissing(browser, siteUrl),
    await scenarioApprovedActionReachesTheConversation(browser, siteUrl),
    await scenarioRejectedActionIsReported(browser, siteUrl),
    await scenarioAnotherAgentStartsWithAnEmptyCall(browser, siteUrl),
  ];
  console.log(JSON.stringify({ status: "ok", results }, null, 2));
} finally {
  for (const cleanup of cleanups.reverse()) await cleanup();
}

async function scenarioEveryModeRenders(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  for (const mode of ["agents", "builder", "rtc", "environment"]) {
    await page.goto(`${siteUrl}/?mode=${mode}`);
    await page.locator("h1").first().waitFor();
    await page.waitForLoadState("networkidle");
  }
  assertNoProblems(problems);
  await page.context().close();
  return "every-mode-renders-without-browser-errors";
}

async function scenarioIncompleteFormShowsWhatIsMissing(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  await page.goto(`${siteUrl}/?mode=builder`);
  const name = page.getByLabel("Agent name");
  const purpose = page.getByLabel("What should it do?");
  await name.fill("Route Concierge");
  await page.getByRole("button", { name: "Draft the behavior" }).click();
  /* nothing is sent, and the keyboard is already where it has to be */
  await page.waitForFunction(() => document.activeElement?.getAttribute("name") === "intent");
  assert.equal(await purpose.getAttribute("aria-invalid"), "true");
  assert.equal(await name.getAttribute("aria-invalid"), null);
  await purpose.fill("Help callers plan a day.");
  assert.equal(await purpose.getAttribute("aria-invalid"), null, "a corrected field is cleared at once");
  assertNoProblems(problems);
  await page.context().close();
  return "incomplete-form-shows-what-is-missing";
}

async function scenarioApprovedActionReachesTheConversation(
  browser: Browser,
  siteUrl: string,
) {
  const { page, problems } = await openPage(browser);
  await startSilentSession(page, siteUrl);

  const card = page.getByRole("article", { name: /asks to run “schedule follow up”/ });
  await card.getByText("Send the route plan").waitFor();
  await card.getByRole("button", { name: "Approve" }).click();
  await card.waitFor({ state: "detached" });
  await transcriptLine(page, "follow_up_scheduled").waitFor();

  await page.getByRole("button", { name: "End", exact: true }).click();
  await page.locator(".callRecap .learning.applied").waitFor();
  await transcriptLine(page, "follow_up_scheduled").waitFor();

  await page.locator(".toolCall.completed", { hasText: "schedule follow up" }).waitFor();

  assertNoProblems(problems);
  await page.context().close();
  return "approved-action-runs-and-reaches-the-conversation";
}

async function scenarioRejectedActionIsReported(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  await startSilentSession(page, siteUrl);

  const card = page.getByRole("article", { name: /asks to run “schedule follow up”/ });
  await card.getByRole("button", { name: "Reject" }).click();
  await card.waitFor({ state: "detached" });
  await transcriptLine(page, "rejected").waitFor();
  assert(
    (await transcriptLine(page, "follow_up_scheduled").count()) === 0,
    "a rejected action must not run",
  );

  assertNoProblems(problems);
  await page.context().close();
  return "rejected-action-is-reported-and-not-run";
}

async function scenarioAnotherAgentStartsWithAnEmptyCall(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  await startSilentSession(page, siteUrl);
  await page.getByRole("article", { name: /asks to run/ }).getByRole("button", { name: "Reject" }).click();
  await transcriptLine(page, "rejected").waitFor();
  await page.getByRole("button", { name: "End", exact: true }).click();
  await page.locator(".callRecap").waitFor();

  /* the server now knows one agent more, as when the builder saves a draft */
  const second = { draftId: "second-agent", publicAgentName: "Second Agent" };
  await page.route("**/builder/agents", async (route) => {
    const response = await route.fetch();
    const { agents, ...rest } = await response.json();
    await route.fulfill({ response, json: { ...rest, agents: [...agents, { ...agents[0], ...second }] } });
  });
  await page.route("**/builder/session", async (route) => {
    const response = await route.fetch({ method: "GET", postData: undefined });
    const session = await response.json();
    await route.fulfill({ response, json: { ...session, artifact: { ...session.artifact, ...second } } });
  });
  const menu = page.getByRole("navigation");
  await menu.getByRole("button", { name: "Agents" }).click();
  await page.locator(".agentRow", { hasText: second.publicAgentName }).click();
  await page.getByRole("button", { name: "Call", exact: true }).last().click();

  await page.getByRole("heading", { name: second.publicAgentName }).waitFor();
  assert.equal(await page.locator(".turn").count(), 0, "a transcript belongs to the agent who spoke");
  assert.equal(await page.locator(".callRecap").count(), 0, "and so does its recap");

  assertNoProblems(problems);
  await page.context().close();
  return "another-agent-starts-with-an-empty-call";
}

async function startSilentSession(page: Page, siteUrl: string): Promise<void> {
  await page.goto(`${siteUrl}/?mode=rtc`);
  await page.getByRole("button", { name: "Start call" }).click();
}

function transcriptLine(page: Page, text: string) {
  return page.locator(".turn.assistant", { hasText: text });
}

async function openPage(browser: Browser): Promise<{ page: Page; problems: string[] }> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  // Web fonts are the only outside dependency; the run must work offline.
  await page.route(/^https:/, (route) => {
    return route.fulfill({ contentType: "text/css", body: "" });
  });
  return { page, problems };
}

function assertNoProblems(problems: string[]): void {
  assert(problems.length === 0, `browser reported: ${problems.join(" | ")}`);
}

async function buildBundle(): Promise<void> {
  const build = Bun.spawn(
    ["pnpm", "exec", "vite", "build", "--outDir", bundleDir, "--logLevel", "warn"],
    {
      cwd: starterRoot,
      stdout: "inherit",
      stderr: "inherit",
      env: {
        ...process.env,
        VITE_BUILDER_API_URL: `http://127.0.0.1:${serverPort}/builder`,
        VITE_VOICE_AUDIO_MODE: "silent",
        VITE_VOICE_CONFIG_URL: `http://127.0.0.1:${serverPort}/config`,
        VITE_VOICE_WS_URL: `ws://127.0.0.1:${serverPort}/voice/ws?tenantId=local&userId=demo`,
      },
    },
  );
  assert((await build.exited) === 0, "the starter bundle must build");
}
