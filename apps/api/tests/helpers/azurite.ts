import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { createServer, connect } from "node:net";
import { dirname, join } from "node:path";

// Starts Azurite (Microsoft's local Blob Storage emulator) for one test file.
// It uses a made-up account with a random key generated for this run, given to
// Azurite through AZURITE_ACCOUNTS, so no storage key is ever written in the code.

const require = createRequire(import.meta.url);
const azuriteDir = dirname(require.resolve("azurite/package.json"));
const blobMain = join(azuriteDir, require("azurite/package.json").bin["azurite-blob"]);

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

// Azurite takes about 8 s to start on its own, longer while the other tests run.
async function waitForPort(port: number, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const open = await new Promise<boolean>((resolve) => {
      const socket = connect(port, "127.0.0.1", () => {
        socket.end();
        resolve(true);
      });
      socket.on("error", () => resolve(false));
    });
    if (open) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Azurite did not start on port ${port}`);
}

export interface RunningAzurite {
  connectionString: string;
  blobEndpoint: string;
  stop(): Promise<void>;
}

export async function startAzurite(): Promise<RunningAzurite> {
  const port = await freePort();
  const account = "claimsmarttest";
  const key = randomBytes(64).toString("base64");
  const child: ChildProcess = spawn(
    process.execPath,
    [
      blobMain,
      "--inMemoryPersistence",
      "--blobHost",
      "127.0.0.1",
      "--blobPort",
      String(port),
      "--silent",
      "--skipApiVersionCheck",
    ],
    { env: { ...process.env, AZURITE_ACCOUNTS: `${account}:${key}` }, stdio: "ignore" },
  );
  await waitForPort(port);
  const blobEndpoint = `http://127.0.0.1:${port}/${account}`;
  return {
    blobEndpoint,
    connectionString: [
      "DefaultEndpointsProtocol=http",
      `AccountName=${account}`,
      `AccountKey=${key}`,
      `BlobEndpoint=${blobEndpoint};`,
    ].join(";"),
    stop: () =>
      new Promise((resolve) => {
        child.once("exit", () => resolve());
        child.kill();
      }),
  };
}
