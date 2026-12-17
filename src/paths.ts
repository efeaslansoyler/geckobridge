// why: Node and Gecko must compute the same paths from the same environment.
import os from "node:os";
import path from "node:path";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, statSync } from "node:fs";

export const PACKAGE = "geckobridge";
export const NAME = "geckobridge";
// why: Match the suggested server name when identifying the client's enabled channel.
export const SERVER_NAME = "geckobridge";
// why: Before 0.5.0 the package was zen-browser-mcp and every directory and loader file used this name.
export const LEGACY_NAME = "zen-mcp";
export const LEGACY_PACKAGE = "zen-browser-mcp";

const home = os.homedir();
const env = process.env;
export const IS_WINDOWS = process.platform === "win32";
const winLocalAppData = env.LOCALAPPDATA || path.join(home, "AppData", "Local");
const winAppData = env.APPDATA || path.join(home, "AppData", "Roaming");

const dataDirFor = (name: string) =>
  env.XDG_DATA_HOME
    ? path.join(env.XDG_DATA_HOME, name)
    : IS_WINDOWS
      ? path.join(winLocalAppData, name, "data")
      : path.join(home, ".local/share", name);
const configDirFor = (name: string) =>
  path.join(env.XDG_CONFIG_HOME || (IS_WINDOWS ? winAppData : path.join(home, ".config")), name);
const stateDirFor = (name: string) =>
  env.XDG_STATE_HOME
    ? path.join(env.XDG_STATE_HOME, name)
    : IS_WINDOWS
      ? path.join(winLocalAppData, name, "state")
      : path.join(home, ".local/state", name);

export const DATA_DIR = dataDirFor(NAME);
export const CONFIG_FILE = path.join(configDirFor(NAME), "config.jsonc");
export const LEGACY_DIRS = {
  data: dataDirFor(LEGACY_NAME),
  config: configDirFor(LEGACY_NAME),
  state: stateDirFor(LEGACY_NAME),
};
// why: The browser rewrites config.jsonc and must leave the user's custom policy file alone.
export const PERMISSIONS_FILE = path.join(path.dirname(CONFIG_FILE), "permissions.jsonc");
export const STATE_DIR = stateDirFor(NAME);
// why: Installations replace DATA_DIR, so keep recipes elsewhere.
export const RECIPES_DIR = path.join(STATE_DIR, "recipes");
// why: Desktop clients may omit XDG_RUNTIME_DIR; prefer the existing per-user directory.
const userRuntime = process.platform === "linux" && process.getuid ? `/run/user/${process.getuid()}` : undefined;
export const RUNTIME_DIR =
  env.XDG_RUNTIME_DIR ||
  (IS_WINDOWS
    ? path.join(winLocalAppData, NAME, "runtime")
    : (userRuntime && existsSync(userRuntime) ? userRuntime : undefined) || env.TMPDIR || "/tmp");
// why: Namespace the runtime path by user when falling back to a shared temp directory.
const runtimeSuffix =
  !IS_WINDOWS && /\/(?:var\/)?tmp\/?$/.test(RUNTIME_DIR)
    ? "-" + [...home].reduce((hash, c) => (Math.imul(hash, 31) + c.codePointAt(0)!) >>> 0, 0).toString(16)
    : "";
export const INSTANCES_DIR = path.join(RUNTIME_DIR, NAME + runtimeSuffix);
export const CODEX_RUNTIME_DIR = path.join(RUNTIME_DIR, `${NAME}${runtimeSuffix}-codex`);
export const OPENCODE_RUNTIME_DIR = path.join(RUNTIME_DIR, `${NAME}${runtimeSuffix}-opencode`);
export const LEGACY_SOCKET = path.join(RUNTIME_DIR, `${NAME}.sock`);
export const LOG_FILE = path.join(runtimeSuffix ? INSTANCES_DIR : RUNTIME_DIR, `${NAME}.log`);

export type ParsedEndpoint =
  { kind: "tcp"; host: "127.0.0.1"; port: number; token?: string } | { kind: "unix"; path: string };

export function formatTcpEndpoint(port: number, token?: string): string {
  return token ? `tcp://127.0.0.1:${port}#${token}` : `tcp://127.0.0.1:${port}`;
}

export function isTcpEndpoint(endpoint: string): boolean {
  return endpoint.startsWith("tcp://");
}

export function displayEndpoint(endpoint: string): string {
  return isTcpEndpoint(endpoint) ? endpoint.replace(/#.*$/, "") : endpoint;
}

// why: Restrict TCP bridge endpoints to loopback so forged metadata cannot redirect calls or tokens off-host.
export function parseEndpoint(endpoint: string): ParsedEndpoint {
  if (isTcpEndpoint(endpoint)) {
    const match = /^tcp:\/\/127\.0\.0\.1:(\d+)(?:#([a-f0-9]{16,128}))?$/i.exec(endpoint);
    const port = match ? Number(match[1]) : 0;
    if (!match || !Number.isInteger(port) || port < 1 || port > 65535)
      throw new Error(`Invalid loopback bridge endpoint: ${displayEndpoint(endpoint)}`);
    return { kind: "tcp", host: "127.0.0.1", port, token: match[2] };
  }
  // why: On Windows, pinned endpoint files such as GECKOBRIDGE_SOCKET store loopback port and token JSON.
  if (IS_WINDOWS && !endpoint.startsWith("\\\\.\\pipe\\") && existsSync(endpoint)) {
    try {
      const raw = JSON.parse(readFileSync(endpoint, "utf8")) as { port?: unknown; token?: unknown };
      if (
        typeof raw?.port === "number" &&
        Number.isInteger(raw.port) &&
        raw.port >= 1 &&
        raw.port <= 65535 &&
        (raw.token === undefined || (typeof raw.token === "string" && /^[a-f0-9]{16,128}$/i.test(raw.token)))
      ) {
        return { kind: "tcp", host: "127.0.0.1", port: raw.port, token: raw.token };
      }
    } catch {}
  }
  return { kind: "unix", path: endpoint };
}

export function windowsPipeName(scope: string): string {
  const hash = [...`${home}\0${scope}`]
    .reduce((acc, c) => (Math.imul(acc, 31) + c.codePointAt(0)!) >>> 0, 0)
    .toString(16);
  const safe = scope.replace(/[^a-z0-9._-]/gi, "_").slice(0, 64);
  return `\\\\.\\pipe\\${NAME}-${hash}-${safe}`;
}

export const PACKAGE_DIR = path.resolve(import.meta.dirname, "..");

// why: npx keeps packages in a cache it may clean or reuse, so hooks pointing there break later.
export function assertStableInstall(dir = PACKAGE_DIR) {
  if (dir.split(/[\\/]/).includes("_npx"))
    throw new Error(
      `Hooks need a lasting install, not the npx cache. Run \`npm install -g ${PACKAGE}\`, then \`${PACKAGE} hooks install\`.`,
    );
}

// why: A checkout can hold an unreleased skill, and its servers run in tests, live checks and worktrees.
export const runsFromCheckout = (dir = PACKAGE_DIR) => existsSync(path.join(dir, ".git"));

export const VERSION: string = JSON.parse(readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8")).version;

// why: With a shared temporary runtime directory another OS user could create a socket at a path we connect to.
export function foreignOwned(file: string) {
  if (IS_WINDOWS || isTcpEndpoint(file) || file.startsWith("\\\\.\\pipe\\")) return false;
  try {
    const stat = statSync(file, { throwIfNoEntry: false });
    return !!stat && !!process.getuid && stat.uid !== process.getuid();
  } catch {
    // why: A path we may not even inspect is not ours to connect to.
    return true;
  }
}

// why: In a shared temp directory another user can create our directory first and plant sockets in it.
export function privateDir(dir: string) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const stat = lstatSync(dir);
  if (!stat.isDirectory() || (!IS_WINDOWS && process.getuid && stat.uid !== process.getuid()))
    throw new Error(`Runtime directory must be a directory that belongs to the current user: ${dir}`);
  // why: Earlier versions created some of these directories with the default umask.
  if (!IS_WINDOWS && (stat.mode & 0o077) !== 0) chmodSync(dir, 0o700);
  return dir;
}

export const shellQuote = (s: string) =>
  IS_WINDOWS ? `"${s.replaceAll('"', '\\"')}"` : "'" + s.replaceAll("'", "'\\''") + "'";
