// why: Run a headless copy from the checkout so live checks cannot touch the user's browser.
// why: Headless Zen cannot exercise the native clipboard or checks that require a visible window.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { browserAt } from "../src/install.ts";
import { browserExecutable } from "../src/launch.ts";
import { prepareProfile } from "../src/profiles.ts";
import { call } from "../src/zen.ts";

const CHECKOUT = fileURLToPath(new URL("..", import.meta.url));
const IS_WIN = process.platform === "win32";
const IS_MAC = process.platform === "darwin";
const resources = (dir: string) => (IS_MAC ? path.join(dir, "Contents", "Resources") : dir);
const LINUX_BINS = [
  "zen-bin",
  "firefox-bin",
  "librewolf-bin",
  "floorp-bin",
  "waterfox-bin",
  "zen",
  "firefox",
  "librewolf",
  "floorp",
  "waterfox",
];
const WIN_BINS = ["zen.exe", "zen-browser.exe", "firefox.exe", "librewolf.exe", "floorp.exe", "waterfox.exe"];

const checks = ["click-outcomes", "clickables", "stale-refs", "hit-test", "loading-reads", "read-diff", "cancellation"];

export type SandboxHandle = {
  runtime: string;
  copy: string;
  file: string;
  env: Record<string, string>;
};

export function browserBinary(installDir: string): string {
  if (IS_MAC) {
    const installation = browserAt(resources(installDir));
    assert(installation, `No browser installation at ${installDir}`);
    return browserExecutable(installation);
  }
  for (const name of IS_WIN ? WIN_BINS : LINUX_BINS) {
    const candidate = path.join(installDir, name);
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {}
  }
  throw new Error(`No supported browser executable found in ${installDir}.`);
}

function copyInstall(installDir: string, copy: string) {
  if (IS_MAC) {
    execFileSync("ditto", [installDir, copy]);
    return;
  }
  if (IS_WIN) {
    const res = spawnSync(
      "robocopy.exe",
      [installDir, copy, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NC", "/NS", "/MT:8"],
      { stdio: "ignore", windowsHide: true },
    );
    assert(res.status !== null && res.status < 8, `robocopy failed with status ${res.status}`);
    return;
  }
  // why: Reflinks avoid copying a full browser install on filesystems that support them.
  execFileSync("cp", ["-a", "--reflink=auto", installDir, copy]);
}

function up(installDir: string, runtime: string, copy: string) {
  const dirs = Object.fromEntries(["config", "data", "state", "cache"].map((name) => [name, path.join(runtime, name)]));
  for (const dir of Object.values(dirs)) fs.mkdirSync(dir);
  fs.mkdirSync(path.dirname(copy), { recursive: true });
  copyInstall(installDir, copy);
  fs.symlinkSync(path.join(CHECKOUT, "browser"), path.join(dirs.data, "geckobridge"), IS_WIN ? "junction" : "dir");
  fs.mkdirSync(path.join(dirs.config, "geckobridge"), { mode: 0o700 });
  fs.writeFileSync(path.join(dirs.config, "geckobridge", "config.json"), JSON.stringify({ mode: "auto" }) + "\n");
  const env = {
    XDG_RUNTIME_DIR: runtime,
    XDG_CONFIG_HOME: dirs.config,
    XDG_DATA_HOME: dirs.data,
    XDG_STATE_HOME: dirs.state,
    XDG_CACHE_HOME: dirs.cache,
    GECKOBRIDGE_SOCKET: path.join(runtime, "geckobridge.sock"),
  };
  const installRes = spawnSync(
    process.execPath,
    [path.join(CHECKOUT, "src/cli.ts"), "install", "--browser", resources(copy)],
    {
      env: { ...process.env, ...env },
      encoding: "utf8",
    },
  );
  if (installRes.status !== 0) {
    const details = [installRes.stdout, installRes.stderr, installRes.error?.message].filter(Boolean).join("\n").trim();
    throw new Error(`cli.ts install --browser ${copy} failed (${installRes.status}): ${details}`);
  }
  const profile = path.join(runtime, "profile");
  prepareProfile(profile);
  const bin = browserBinary(copy);
  // why: Passing a startup URL makes Zen mark the window unsynced and skip workspace persistence.
  const browser = spawn(bin, ["--headless", "--no-remote", "--profile", profile], {
    env: { ...process.env, ...env },
    stdio: "ignore",
    detached: true,
    windowsHide: true,
  });
  assert(browser.pid, "Could not start the sandbox browser.");
  browser.unref();
  fs.writeFileSync(path.join(runtime, "browser.pid"), String(browser.pid));
  fs.writeFileSync(path.join(runtime, "install"), copy);
  const file = path.join(runtime, IS_WIN ? "env.ps1" : "env");
  fs.writeFileSync(
    file,
    Object.entries(env)
      .map(([key, value]) => (IS_WIN ? `$env:${key} = '${value.replaceAll("'", "''")}'\n` : `export ${key}=${value}\n`))
      .join(""),
  );
  return { file, env };
}

export function stopSandbox(runtime: string, copy: string) {
  try {
    const pid = Number(fs.readFileSync(path.join(runtime, "browser.pid"), "utf8"));
    if (IS_WIN) spawnSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    else process.kill(pid);
  } catch {}
  fs.rmSync(copy, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  fs.rmSync(runtime, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}

export async function startSandbox(installDir: string): Promise<SandboxHandle> {
  if (IS_MAC && installDir.endsWith("/Contents/Resources")) installDir = path.resolve(installDir, "../..");
  assert(
    fs.existsSync(path.join(resources(installDir), "application.ini")),
    `No browser installation at ${installDir}.`,
  );
  const linuxRuntimeRoot = `/run/user/${process.getuid?.() ?? 0}`;
  const runtimeRoot = IS_MAC
    ? "/private/tmp"
    : IS_WIN
      ? os.tmpdir()
      : fs.existsSync(linuxRuntimeRoot)
        ? linuxRuntimeRoot
        : os.tmpdir();
  const runtime = fs.mkdtempSync(path.join(runtimeRoot, "zs."));
  const copy = path.join(
    os.homedir(),
    ".cache",
    "geckobridge-sandbox",
    path.basename(runtime) + (IS_MAC ? ".app" : ""),
  );
  assert(!fs.existsSync(copy), `Sandbox directory already exists: ${copy}`);
  try {
    const { file, env } = up(installDir, runtime, copy);
    const socket = env.GECKOBRIDGE_SOCKET;
    for (let i = 0; i < 450 && !fs.existsSync(socket); i++) await sleep(100);
    const stat = fs.lstatSync(socket, { throwIfNoEntry: false });
    assert(IS_WIN ? stat?.isFile() : stat?.isSocket(), `No sandbox socket at ${socket}`);
    // why: Wait until the first browser window finishes delayed startup so immediate checks see gBrowser and workspaces.
    const savedEnv = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
    Object.assign(process.env, env);
    try {
      for (let i = 0; i < 150; i++) {
        const ready = await call(
          "chrome_eval",
          { code: "h.browserWindows().some(w => w.gBrowser && w.gBrowserInit?.delayedStartupFinished)" },
          2000,
        )
          .then((res) => (res[0] as { text?: string } | undefined)?.text === "true")
          .catch(() => false);
        if (ready) break;
        await sleep(100);
      }
    } finally {
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
    return { runtime, copy, file, env };
  } catch (error) {
    const log = path.join(runtime, "geckobridge.log");
    if (fs.existsSync(log)) console.error(fs.readFileSync(log, "utf8"));
    stopSandbox(runtime, copy);
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const [command, arg] = process.argv.slice(2);
  if (command === "up" || command === "check") {
    const defaultInstall = IS_WIN
      ? path.join(process.env.ProgramFiles || "C:\\Program Files", "Zen Browser")
      : IS_MAC
        ? "/Applications/Zen.app"
        : "/opt/zen-browser-bin";
    const installDir = arg ?? defaultInstall;
    const handle = await startSandbox(installDir);
    try {
      if (command === "up") {
        console.log(
          IS_WIN
            ? `Sandbox ready. In PowerShell:\n  . ${handle.file}\nStop it with:\n  node scripts/sandbox.ts down ${handle.runtime}`
            : `Sandbox ready. In the shell that runs gbctl and checks:\n  source ${handle.file}\nStop it with:\n  node scripts/sandbox.ts down ${handle.runtime}`,
        );
      } else {
        for (const check of checks) {
          const script = `scripts/check-${check}.ts`;
          console.log(`Running ${script}`);
          execFileSync(process.execPath, [script], {
            cwd: CHECKOUT,
            env: {
              ...process.env,
              ...handle.env,
              HOME: handle.runtime,
              CODEX_HOME: undefined,
              CLAUDE_CONFIG_DIR: undefined,
            },
            stdio: "inherit",
            timeout: 120000,
          });
        }
        console.log(`All ${checks.length} headless checks passed.`);
      }
    } finally {
      if (command === "check") stopSandbox(handle.runtime, handle.copy);
    }
  } else if (command === "down") {
    const runtime = arg;
    assert(
      runtime && path.basename(runtime).startsWith("zs.") && fs.existsSync(path.join(runtime, "install")),
      `Not a sandbox: ${runtime}`,
    );
    stopSandbox(runtime, fs.readFileSync(path.join(runtime, "install"), "utf8"));
  } else {
    console.error("usage: node scripts/sandbox.ts up|check [browser install dir] | down <sandbox dir>");
    process.exit(1);
  }
}
