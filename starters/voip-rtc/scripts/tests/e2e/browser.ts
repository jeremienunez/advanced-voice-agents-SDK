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
    await scenarioApprovedActionReachesTheConversation(browser, siteUrl),
    await scenarioRejectedActionIsReported(browser, siteUrl),
  ];
  console.log(JSON.stringify({ status: "ok", results }, null, 2));
} finally {
  for (const cleanup of cleanups.reverse()) await cleanup();
}

async function scenarioEveryModeRenders(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  for (const mode of ["command", "builder", "agents", "environment", "rtc"]) {
    await page.goto(`${siteUrl}/?mode=${mode}`);
    await page.locator("h1").first().waitFor();
    await page.waitForLoadState("networkidle");
  }
  assertNoProblems(problems);
  await page.context().close();
  return "every-mode-renders-without-browser-errors";
}

async function scenarioApprovedActionReachesTheConversation(
  browser: Browser,
  siteUrl: string,
) {
  const { page, problems } = await openPage(browser);
  await startSilentSession(page, siteUrl);

  const card = page.getByRole("article", { name: /asks to run schedule_follow_up/ });
  await card.getByText("Send the route plan").waitFor();
  await card.getByRole("button", { name: "Approve" }).click();
  await card.waitFor({ state: "detached" });
  await transcriptLine(page, "follow_up_scheduled").waitFor();

  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await page.locator(".learningTimelineSteps .active", { hasText: "applied" }).waitFor();
  await transcriptLine(page, "follow_up_scheduled").waitFor();

  await page.getByRole("button", { name: /diagnostics/i }).first().click();
  await page.locator(".toolCall.completed", { hasText: "schedule_follow_up" }).waitFor();

  assertNoProblems(problems);
  await page.context().close();
  return "approved-action-runs-and-reaches-the-conversation";
}

async function scenarioRejectedActionIsReported(browser: Browser, siteUrl: string) {
  const { page, problems } = await openPage(browser);
  await startSilentSession(page, siteUrl);

  const card = page.getByRole("article", { name: /asks to run schedule_follow_up/ });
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

async function startSilentSession(page: Page, siteUrl: string): Promise<void> {
  await page.goto(`${siteUrl}/?mode=rtc`);
  await page.locator("select[name=audioMode]").selectOption("silent");
  await page.getByRole("button", { name: "Start RTC" }).click();
}

function transcriptLine(page: Page, text: string) {
  return page.locator(".rtcLiveTranscript", { hasText: text });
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
        VITE_VOICE_CONFIG_URL: `http://127.0.0.1:${serverPort}/config`,
        VITE_VOICE_WS_URL: `ws://127.0.0.1:${serverPort}/voice/ws?tenantId=local&userId=demo`,
      },
    },
  );
  assert((await build.exited) === 0, "the starter bundle must build");
}
