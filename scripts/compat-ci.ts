import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startSandbox, stopSandbox } from "./sandbox.ts";

const CHECKOUT = fileURLToPath(new URL("..", import.meta.url));
const BROWSER_ORDER = ["zen", "firefox", "firefox-esr", "librewolf", "floorp", "waterfox"];
const OS_ORDER = ["linux", "windows", "macos"];
const BASE_CHECKS = [
  "compat",
  "screenshots",
  "network-diagnostics",
  "opened-tabs",
  "web-vitals",
  "read-diff",
  "hit-test",
  "permissions",
  "cancellation",
  "tab-access",
  "downloads",
  "watch",
  "inspection",
  "multi-pick",
  "recordings",
];

type CheckResult = {
  name: string;
  status: "pass" | "fail";
  durationMs: number;
  error?: string;
};

type MatrixEntry = {
  browser: string;
  os: string;
  status: "pass" | "fail" | "error";
  name: string;
  version: string | null;
  geckoVersion: string | null;
  buildId: string | null;
  checkedAt: string;
  durationMs: number;
  passed: number;
  failed: number;
  total: number;
  checks: CheckResult[];
  error: string | null;
};

function parseFlags(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) flags[key] = true;
    else {
      flags[key] = next;
      i++;
    }
  }
  return flags;
}

function iniValue(file: string, key: string): string | null {
  try {
    const text = fs.readFileSync(file, "utf8");
    return new RegExp(`^${key}=(.+)$`, "m").exec(text)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

function readMetadata(installDir: string, browserId: string) {
  const appIni = path.join(installDir, "application.ini");
  const platformIni = path.join(installDir, "platform.ini");
  return {
    name: iniValue(appIni, "Name") ?? browserId,
    version: iniValue(appIni, "Version"),
    buildId: iniValue(appIni, "BuildID"),
    geckoVersion: iniValue(platformIni, "Milestone"),
  };
}

function trimError(output: string): string {
  const lines = output
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
  return lines.slice(-12).join("\n").slice(-1000) || "Check failed with no output.";
}

function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function checkArgs(browserId: string, check: string): string[] {
  const args = [`scripts/check-${check}.ts`];
  if (check === "downloads" && browserId === "waterfox") args.push("--native-dialog");
  return args;
}

async function runSuite(flags: Record<string, string | boolean>) {
  const browser = String(flags.browser ?? "");
  const installDir = String(flags.dir ?? "");
  const out = String(flags.out ?? "");
  const osName = String(
    flags.os ?? (process.platform === "win32" ? "windows" : process.platform === "darwin" ? "macos" : "linux"),
  );
  const allowFail = Boolean(flags["allow-fail"]);
  if (!browser || !installDir || !out) {
    throw new Error(
      "usage: compat-ci.ts run --browser <id> --dir <installDir> --out <json> [--os <os>] [--allow-fail]",
    );
  }

  const startedAt = Date.now();
  const checkedAt = new Date().toISOString();
  const meta = readMetadata(installDir, browser);
  const suite = browser === "zen" ? [...BASE_CHECKS, "workspace"] : BASE_CHECKS;
  const results: CheckResult[] = [];
  let fatalError: string | null = null;

  let handle;
  try {
    handle = await startSandbox(installDir);
    const childEnv: NodeJS.ProcessEnv = {
      ...process.env,
      ...handle.env,
      HOME: handle.runtime,
      CODEX_HOME: undefined,
      CLAUDE_CONFIG_DIR: undefined,
    };

    for (const check of suite) {
      const checkStart = Date.now();
      const args = checkArgs(browser, check);
      console.log(`→ [${osName}/${browser}] ${args.join(" ")}`);
      const res = spawnSync(process.execPath, args, {
        cwd: CHECKOUT,
        env: childEnv,
        encoding: "utf8",
        timeout: 180_000,
      });
      const durationMs = Date.now() - checkStart;
      if (res.status === 0 && !res.error) {
        console.log(`✓ [${osName}/${browser}] ${check} (${durationMs}ms)`);
        results.push({ name: check, status: "pass", durationMs });
      } else {
        const combined = [res.stdout, res.stderr, res.error?.message].filter(Boolean).join("\n");
        const error = trimError(combined);
        console.error(`✗ [${osName}/${browser}] ${check} (${durationMs}ms)\n${error}`);
        results.push({ name: check, status: "fail", durationMs, error });
      }
    }
  } catch (error) {
    fatalError = error instanceof Error ? error.message : String(error);
    console.error(`✗ [${osName}/${browser}] startup failed: ${fatalError}`);
  } finally {
    if (handle) stopSandbox(handle.runtime, handle.copy);
  }

  const passed = results.filter((r) => r.status === "pass").length;
  const failed = results.filter((r) => r.status === "fail").length;
  const entry: MatrixEntry = {
    browser,
    os: osName,
    status: fatalError ? "error" : failed === 0 && passed === suite.length ? "pass" : "fail",
    name: meta.name,
    version: meta.version,
    geckoVersion: meta.geckoVersion,
    buildId: meta.buildId,
    checkedAt,
    durationMs: Date.now() - startedAt,
    passed,
    failed,
    total: suite.length,
    checks: results,
    error: fatalError,
  };
  writeJson(out, entry);
  console.log(`Summary [${osName}/${browser}]: ${entry.status} (${passed}/${suite.length} passed)`);
  if (!allowFail && entry.status !== "pass") process.exitCode = 1;
}

function recordError(flags: Record<string, string | boolean>) {
  const browser = String(flags.browser ?? "");
  const osName = String(flags.os ?? "");
  const out = String(flags.out ?? "");
  const error = String(flags.error ?? "Browser installation failed.");
  if (!browser || !osName || !out) {
    throw new Error("usage: compat-ci.ts record-error --browser <id> --os <os> --out <json> --error <msg>");
  }
  const entry: MatrixEntry = {
    browser,
    os: osName,
    status: "error",
    name: browser,
    version: null,
    geckoVersion: null,
    buildId: null,
    checkedAt: new Date().toISOString(),
    durationMs: 0,
    passed: 0,
    failed: 0,
    total: browser === "zen" ? BASE_CHECKS.length + 1 : BASE_CHECKS.length,
    checks: [],
    error,
  };
  writeJson(out, entry);
}

function collectJsonFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectJsonFiles(full));
    else if (entry.name.endsWith(".json")) files.push(full);
  }
  return files;
}

function sortEntries(entries: MatrixEntry[]) {
  const expected = BROWSER_ORDER.flatMap((browser) => OS_ORDER.map((os) => `${os}/${browser}`));
  const missing = new Set(expected);
  const results = new Map<string, MatrixEntry>();
  for (const entry of entries) {
    const key = `${entry.os}/${entry.browser}`;
    if (!missing.delete(key)) throw new Error(`Unexpected or duplicate compatibility result: ${key}`);
    results.set(key, entry);
  }
  if (missing.size) throw new Error(`Missing compatibility results: ${[...missing].join(", ")}`);
  return expected.map((key) => results.get(key)!);
}

function formatSummary(entries: MatrixEntry[], checkedAt: string, commit: string | null) {
  const lines = [
    "# Browser compatibility matrix",
    "",
    `Checked at \`${checkedAt}\`${commit ? ` on \`${commit.slice(0, 7)}\`` : ""}.`,
    "",
    "| Browser | OS | Version | Gecko | Status | Checks | Duration |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const e of entries) {
    const badge = e.status === "pass" ? "✅ pass" : e.status === "fail" ? "❌ fail" : "⚠️ error";
    const dur = `${Math.round(e.durationMs / 1000)}s`;
    lines.push(
      `| ${e.name} (\`${e.browser}\`) | ${e.os} | ${e.version ?? "—"} | ${e.geckoVersion ?? "—"} | ${badge} | ${e.passed}/${e.total} | ${dur} |`,
    );
  }
  const failing = entries.filter((e) => e.status !== "pass");
  if (failing.length > 0) {
    lines.push("", "## Failures", "");
    for (const e of failing) {
      lines.push(`### ${e.browser} (${e.os})`);
      if (e.error) lines.push("", "```text", e.error, "```");
      for (const c of e.checks.filter((item) => item.status === "fail")) {
        lines.push("", `- **${c.name}**`, "```text", c.error ?? "Failed", "```");
      }
    }
  }
  return lines.join("\n") + "\n";
}

function mergeResults(flags: Record<string, string | boolean>) {
  const inputDir = String(flags.in ?? "");
  const out = String(flags.out ?? "");
  const summaryPath = typeof flags.summary === "string" ? flags.summary : undefined;
  const commit = typeof flags.commit === "string" && flags.commit ? flags.commit : null;
  const runUrl = typeof flags["run-url"] === "string" && flags["run-url"] ? flags["run-url"] : null;
  if (!inputDir || !out) {
    throw new Error("usage: compat-ci.ts merge --in <dir> --out <results.json> [--summary <md>] [--commit <sha>]");
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(CHECKOUT, "package.json"), "utf8")) as { version: string };
  const entries = sortEntries(
    collectJsonFiles(inputDir).map((file) => JSON.parse(fs.readFileSync(file, "utf8")) as MatrixEntry),
  );
  const checkedAt = new Date().toISOString();
  const passed = entries.filter((e) => e.status === "pass").length;
  const failed = entries.length - passed;
  const payload = {
    schemaVersion: 1,
    checkedAt,
    commit,
    packageVersion: pkg.version,
    runUrl,
    summary: { passed, failed, total: entries.length },
    entries,
  };
  writeJson(out, payload);

  const md = formatSummary(entries, checkedAt, commit);
  if (summaryPath) fs.appendFileSync(summaryPath, md);
  else console.log(md);

  if (failed > 0) process.exitCode = 1;
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);
if (cmd === "run") await runSuite(flags);
else if (cmd === "record-error") recordError(flags);
else if (cmd === "merge") mergeResults(flags);
else {
  console.error("usage: node scripts/compat-ci.ts run|record-error|merge [options]");
  process.exit(1);
}
