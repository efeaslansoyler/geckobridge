// why: Run a headless copy from the checkout so live checks cannot touch the user's browser.
// why: Headless Zen cannot exercise the native clipboard or checks that require a visible window.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const CHECKOUT = fileURLToPath(new URL("..", import.meta.url));
const [command, arg] = process.argv.slice(2);

const checks = ["click-outcomes", "clickables", "stale-refs", "hit-test", "loading-reads", "read-diff", "cancellation"];

function up(installDir: string, runtime: string, copy: string) {
  const dirs = Object.fromEntries(["config", "data", "state", "cache"].map((name) => [name, path.join(runtime, name)]));
  for (const dir of Object.values(dirs)) fs.mkdirSync(dir);
  fs.mkdirSync(path.dirname(copy), { recursive: true });
  // why: Reflinks avoid copying a full browser install on filesystems that support them.
  execFileSync("cp", ["-a", "--reflink=auto", installDir, copy]);
  fs.symlinkSync(path.join(CHECKOUT, "browser"), path.join(dirs.data, "zen-mcp"));
  fs.mkdirSync(path.join(dirs.config, "zen-mcp"), { mode: 0o700 });
  fs.writeFileSync(path.join(dirs.config, "zen-mcp", "config.json"), JSON.stringify({ mode: "auto" }) + "\n");
  const env = {
    XDG_RUNTIME_DIR: runtime,
    XDG_CONFIG_HOME: dirs.config,
    XDG_DATA_HOME: dirs.data,
    XDG_STATE_HOME: dirs.state,
    XDG_CACHE_HOME: dirs.cache,
    ZEN_MCP_SOCKET: path.join(runtime, "zen-mcp.sock"),
  };
  execFileSync(process.execPath, [path.join(CHECKOUT, "src/cli.ts"), "install", "--browser", copy], {
    env: { ...process.env, ...env },
    stdio: "ignore",
  });
  const profile = path.join(runtime, "profile");
  fs.mkdirSync(profile);
  const browser = spawn(
    path.join(copy, "zen-bin"),
    ["--headless", "--no-remote", "--profile", profile, "about:blank"],
    {
      env: { ...process.env, ...env },
      stdio: "ignore",
      detached: true,
    },
  );
  assert(browser.pid, "Could not start the sandbox browser.");
  browser.unref();
  fs.writeFileSync(path.join(runtime, "browser.pid"), String(browser.pid));
  fs.writeFileSync(path.join(runtime, "install"), copy);
  const file = path.join(runtime, "env");
  fs.writeFileSync(
    file,
    Object.entries(env)
      .map(([key, value]) => `export ${key}=${value}\n`)
      .join(""),
  );
  return { file, env };
}

function down(runtime: string, copy: string) {
  try {
    process.kill(Number(fs.readFileSync(path.join(runtime, "browser.pid"), "utf8")));
  } catch {}
  fs.rmSync(copy, { recursive: true, force: true });
  fs.rmSync(runtime, { recursive: true, force: true });
}

if (command === "up" || command === "check") {
  const installDir = arg ?? "/opt/zen-browser-bin";
  assert(fs.existsSync(path.join(installDir, "application.ini")), `No browser installation at ${installDir}.`);
  const runtime = fs.mkdtempSync(path.join(`/run/user/${process.getuid!()}`, "zs."));
  const copy = path.join(os.homedir(), ".cache", "zen-mcp-sandbox", path.basename(runtime));
  assert(!fs.existsSync(copy), `Sandbox directory already exists: ${copy}`);
  try {
    const { file, env } = up(installDir, runtime, copy);
    const socket = env.ZEN_MCP_SOCKET;
    for (let i = 0; i < 300 && !fs.existsSync(socket); i++) await sleep(100);
    assert(fs.lstatSync(socket, { throwIfNoEntry: false })?.isSocket(), `No sandbox socket at ${socket}`);
    if (command === "up") {
      console.log(
        `Sandbox ready. In the shell that runs zenctl and checks:\n  source ${file}\nStop it with:\n  node scripts/sandbox.ts down ${runtime}`,
      );
    } else {
      for (const check of checks) {
        const script = `scripts/check-${check}.ts`;
        console.log(`Running ${script}`);
        execFileSync(process.execPath, [script], {
          cwd: CHECKOUT,
          env: { ...process.env, ...env, HOME: runtime, CODEX_HOME: undefined, CLAUDE_CONFIG_DIR: undefined },
          stdio: "inherit",
          timeout: 120000,
        });
      }
      console.log(`All ${checks.length} headless checks passed.`);
    }
  } finally {
    if (command === "check") down(runtime, copy);
  }
} else if (command === "down") {
  const runtime = arg;
  assert(
    runtime && path.basename(runtime).startsWith("zs.") && fs.existsSync(path.join(runtime, "env")),
    `Not a sandbox: ${runtime}`,
  );
  down(runtime, fs.readFileSync(path.join(runtime, "install"), "utf8"));
} else {
  console.error("usage: node scripts/sandbox.ts up|check [zen install dir] | down <sandbox dir>");
  process.exit(1);
}
