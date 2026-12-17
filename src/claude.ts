import { execFileSync } from "node:child_process";
import { closeSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { LEGACY_NAME, SERVER_NAME } from "./paths.ts";

export function channelEnabled(): boolean {
  if (process.env.GECKOBRIDGE_CHANNEL) return process.env.GECKOBRIDGE_CHANNEL === "1";
  const args = processInfo(clientPid())?.args ?? [];
  return args.some((a) => /^--(dangerously-load-development-)?channels\b/.test(a)) && channelArgs(args);
}

// why: Claude Code ignores channel flags in print or stream-json mode.
export function channelArgs(args: string[]): boolean {
  const names = new Set([`server:${SERVER_NAME}`]);
  const headless = args.some(
    (a, i) =>
      a === "-p" ||
      a === "--print" ||
      a === "--input-format=stream-json" ||
      (a === "--input-format" && args[i + 1] === "stream-json"),
  );
  return !headless && args.some((a) => a.split(/[\s,=]+/).some((t) => names.has(t)));
}

// why: Before 0.5.0 the suggested server name was "zen", so channels started with this flag stay silent.
export function legacyChannelArgs(args: string[]): boolean {
  const tokens = args.flatMap((a) => a.split(/[\s,=]+/));
  return (
    tokens.some((t) => t === "server:zen" || t === `server:${LEGACY_NAME}`) && !tokens.includes(`server:${SERVER_NAME}`)
  );
}

function splitWindowsArgs(commandLine: string): string[] {
  const args: string[] = [];
  let current = "";
  let quote = false;
  for (let i = 0; i < commandLine.length; i++) {
    const ch = commandLine[i];
    if (ch === '"') quote = !quote;
    else if (!quote && /\s/.test(ch)) {
      if (current) {
        args.push(current);
        current = "";
      }
    } else current += ch;
  }
  if (current) args.push(current);
  return args;
}

export function processInfo(pid: number): { args: string[]; ppid: number } | null {
  if (process.platform === "win32") {
    try {
      const script = `$p = Get-CimInstance Win32_Process -Filter 'ProcessId=${Math.trunc(pid)}'; if ($p) { ConvertTo-Json -Compress @{ ppid = [int]$p.ParentProcessId; cmd = [string]$p.CommandLine } }`;
      const out = execFileSync("powershell.exe", ["-NoProfile", "-Command", script], {
        encoding: "utf8",
        timeout: 3000,
        windowsHide: true,
      }).trim();
      if (!out) return null;
      const parsed = JSON.parse(out) as { ppid?: number; cmd?: string };
      return { args: splitWindowsArgs(parsed.cmd ?? ""), ppid: Number(parsed.ppid ?? 0) };
    } catch {
      return null;
    }
  }
  try {
    const args = readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0");
    const ppid = Number(readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" ")[1]);
    return { args, ppid };
  } catch {}
  try {
    const out = execFileSync("ps", ["-o", "ppid=,args=", "-p", String(pid)], { encoding: "utf8" }).trim();
    const [ppid, ...args] = out.split(/\s+/);
    return { args, ppid: Number(ppid) };
  } catch {
    return null;
  }
}

const LAUNCHER = /^-?((ba|da|z|k|fi)?sh|cmd|powershell|pwsh|npm|npx|pnpm|yarn)(-cli)?(\.(exe|cmd|bat|[cm]?js))?$/i;
const programName = (word = "") => path.basename(word.split(" ")[0]).toLowerCase();

// why: npx or a shell may stand between the client and the MCP server or prompt hook it starts.
export function clientPid(): number {
  let pid = process.ppid;
  for (let proc = processInfo(pid); proc && proc.ppid > 1; proc = processInfo(pid)) {
    const [command, script] = proc.args;
    const base = programName(command);
    if (!LAUNCHER.test(programName(base === "node" || base === "node.exe" ? script : command))) break;
    pid = proc.ppid;
  }
  return pid;
}

function environmentValue(pid: number, name: string): string | undefined {
  if (process.platform === "win32") throw new Error("Ancestor environment inspection is unavailable on Windows.");
  const entries =
    process.platform === "linux"
      ? readFileSync(`/proc/${pid}/environ`, "utf8").split("\0")
      : execFileSync("ps", ["-E", "-ww", "-o", "command=", "-p", String(pid)], { encoding: "utf8" }).split(/\s+/);
  return entries.find((entry) => entry.startsWith(`${name}=`))?.slice(name.length + 1);
}

// why: A shell passes an agent's variables on to agents started in it; init and systemd adopt orphans, whose starter is unknown.
export function inheritedFromAncestor(name: string, value: string, pid = clientPid()): boolean {
  const parent = processInfo(pid)?.ppid ?? 0;
  if (parent <= 1 || programName(processInfo(parent)?.args[0]) === "systemd") return true;
  for (let above = parent; above > 1; above = processInfo(above)?.ppid ?? 0) {
    try {
      if (environmentValue(above, name) === value) return true;
    } catch {
      if (above === parent) return true;
    }
  }
  return false;
}

// why: Claude titles come from an undocumented per-PID format, so menus need a fallback short ID.
export function claudeTitle(
  pid = process.ppid,
  home = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"),
) {
  try {
    const { sessionId, cwd } = JSON.parse(readFileSync(path.join(home, "sessions", `${pid}.json`), "utf8"));
    if (typeof sessionId !== "string" || typeof cwd !== "string") return undefined;
    const file = path.join(home, "projects", cwd.replace(/[^A-Za-z0-9]/g, "-"), `${sessionId}.jsonl`);
    // why: Title records recur in transcripts, so scan a bounded tail rather than reading the entire transcript.
    const size = statSync(file).size,
      length = Math.min(size, 512 * 1024);
    const buffer = Buffer.alloc(length),
      fd = openSync(file, "r");
    try {
      readSync(fd, buffer, 0, length, size - length);
    } finally {
      closeSync(fd);
    }
    let custom: string | undefined, ai: string | undefined;
    for (const line of buffer.toString("utf8").split("\n")) {
      if (!line.includes("-title")) continue;
      try {
        const entry = JSON.parse(line);
        if (entry.type === "custom-title" && entry.customTitle) custom = entry.customTitle;
        if (entry.type === "ai-title" && entry.aiTitle) ai = entry.aiTitle;
      } catch {}
    }
    return (custom ?? ai)?.trim() || undefined;
  } catch {
    return undefined;
  }
}
