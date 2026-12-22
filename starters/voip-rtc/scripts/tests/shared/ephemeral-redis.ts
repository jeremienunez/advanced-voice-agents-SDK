import { createServer } from "node:net";

export interface EphemeralRedis {
  url: string;
  stop(): Promise<void>;
}

/** A throwaway Redis in Docker, without persistence. */
export async function startEphemeralRedis(): Promise<EphemeralRedis> {
  const containerName = `voiceagentsdk-redis-bdd-${crypto.randomUUID()}`;
  const port = await findFreePort();
  await docker([
    "run",
    "-d",
    "--rm",
    "--name",
    containerName,
    "-p",
    `127.0.0.1:${port}:6379`,
    "redis:7-alpine",
    "redis-server",
    "--save",
    "",
    "--appendonly",
    "no",
  ]);
  await waitForRedis(containerName);
  return {
    url: `redis://127.0.0.1:${port}/0`,
    stop: () => docker(["rm", "-f", containerName], { allowFailure: true }),
  };
}

async function waitForRedis(containerName: string): Promise<void> {
  await waitFor(async () => {
    const proc = Bun.spawn(["docker", "exec", containerName, "redis-cli", "ping"], {
      stdout: "pipe",
      stderr: "pipe",
    });
    return (await proc.exited) === 0;
  });
}

export async function waitFor(predicate: () => Promise<boolean>): Promise<void> {
  const startedAt = Date.now();
  while (!(await predicate())) {
    if (Date.now() - startedAt > 10_000) {
      throw new Error("Timed out waiting for Redis BDD condition");
    }
    await Bun.sleep(100);
  }
}

async function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (typeof address === "object" && address?.port) {
        server.close(() => resolve(address.port));
        return;
      }
      server.close(() => reject(new Error("Unable to allocate a free port")));
    });
    server.on("error", reject);
  });
}

async function docker(args: string[], options?: { allowFailure?: boolean }): Promise<void> {
  const proc = Bun.spawn(["docker", ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stderr, code] = await Promise.all([
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0 && !options?.allowFailure) {
    throw new Error(`docker ${args.join(" ")} failed with ${code}: ${stderr}`);
  }
}
