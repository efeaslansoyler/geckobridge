// why: Inspect macOS Gatekeeper quarantine and codesign status without modifying .app bundles.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const QUARANTINE_ATTR = "com.apple.quarantine";
const QUARANTINE_APPROVED_BIT = 0x0040;
const XATTR_BIN = "/usr/bin/xattr";
const CODESIGN_BIN = "/usr/bin/codesign";
const XATTR_TIMEOUT_MS = 1000;
const CODESIGN_TIMEOUT_MS = 10000;

export type CommandResult = {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: NodeJS.ErrnoException;
};

export type CommandRunner = (file: string, args: string[], timeoutMs: number) => CommandResult;

export type QuarantineStatus =
  | { status: "none" }
  | { status: "approved"; flags: string }
  | { status: "pending"; flags: string }
  | { status: "unknown"; detail: string };

export type SignatureStatus =
  | { status: "valid" }
  | { status: "expected-loader"; files: string[] }
  | { status: "custom-loader"; files: string[] }
  | { status: "unexpected"; detail: string }
  | { status: "unavailable"; detail: string };

export type ExpectedLoaderFiles = {
  owned: string[];
  custom?: string[];
};

export type MacBundleStatus = {
  bundle: string;
  quarantine: QuarantineStatus;
  signature: SignatureStatus;
};

export const defaultCommandRunner: CommandRunner = (file, args, timeoutMs) => {
  const result = spawnSync(file, args, {
    encoding: "utf8",
    timeout: timeoutMs,
    env: { ...process.env, LC_ALL: "C" },
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error as NodeJS.ErrnoException | undefined,
  };
};

export function macBundleRoot(dir: string): string | null {
  let resources: string;
  try {
    resources = fs.realpathSync(dir);
  } catch {
    return null;
  }
  const contents = path.dirname(resources);
  const bundle = path.dirname(contents);
  const name = path.basename(bundle);
  return path.basename(resources) === "Resources" &&
    path.basename(contents) === "Contents" &&
    name.length > 4 &&
    name.toLowerCase().endsWith(".app")
    ? bundle
    : null;
}

function commandFailure(result: CommandResult): string {
  if (result.error) return result.error.code ?? result.error.message;
  const line = firstLine(result.stderr) || firstLine(result.stdout);
  return line || `exit ${result.status ?? "unknown"}`;
}

function firstLine(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  // why: codesign --verbose emits --prepared/--validated progress lines ahead of the actual error.
  return lines.find((line) => !/^--(?:prepared|validated):/i.test(line)) ?? lines[0] ?? "";
}

export function parseQuarantineValue(raw: string): QuarantineStatus {
  const text = raw.trim();
  const parts = text.split(";");
  const flagsHex = parts[0]?.trim() ?? "";
  if (parts.length < 2 || !/^[0-9a-fA-F]{4,8}$/.test(flagsHex)) {
    return { status: "unknown", detail: text || "empty quarantine attribute" };
  }
  const flags = Number.parseInt(flagsHex, 16);
  return (flags & QUARANTINE_APPROVED_BIT) !== 0
    ? { status: "approved", flags: flagsHex }
    : { status: "pending", flags: flagsHex };
}

export function inspectQuarantine(bundle: string, run: CommandRunner = defaultCommandRunner): QuarantineStatus {
  const read = run(XATTR_BIN, ["-p", QUARANTINE_ATTR, bundle], XATTR_TIMEOUT_MS);
  if (read.error || read.status === null) return { status: "unknown", detail: commandFailure(read) };
  if (read.status === 0) return parseQuarantineValue(read.stdout);
  if (/No such xattr:\s*com\.apple\.quarantine/i.test(read.stderr)) return { status: "none" };
  // why: Fall back to listing attributes so localized or changed xattr wording still separates missing from unreadable.
  const list = run(XATTR_BIN, [bundle], XATTR_TIMEOUT_MS);
  if (!list.error && list.status === 0) {
    const attrs = list.stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!attrs.includes(QUARANTINE_ATTR)) return { status: "none" };
  }
  return { status: "unknown", detail: commandFailure(read) };
}

function normalizeBundleRelative(bundle: string, rawPath: string): string | null {
  const clean = rawPath.trim().replaceAll("\\", "/");
  if (!clean) return null;
  const bases = [bundle.replaceAll("\\", "/").replace(/\/+$/, "")];
  const unprefixed = bases[0].replace(/^\/private(?=\/(?:var|tmp)\/)/, "");
  if (unprefixed !== bases[0]) bases.push(unprefixed);
  for (const base of bases) {
    if (clean.startsWith(base + "/")) return path.posix.normalize(clean.slice(base.length + 1));
  }
  if (!clean.startsWith("/")) {
    const normalized = path.posix.normalize(clean.replace(/^\.\//, ""));
    if (normalized && normalized !== "." && !normalized.startsWith("../")) return normalized;
  }
  return null;
}

function matchesBundleHeader(bundle: string, headerPath: string): boolean {
  const clean = headerPath.trim().replaceAll("\\", "/").replace(/\/+$/, "");
  const canonical = bundle.replaceAll("\\", "/").replace(/\/+$/, "");
  const unprefixed = canonical.replace(/^\/private(?=\/(?:var|tmp)\/)/, "");
  return clean === canonical || clean === unprefixed;
}

export function inspectSignature(
  bundle: string,
  expected: ExpectedLoaderFiles,
  run: CommandRunner = defaultCommandRunner,
): SignatureStatus {
  // why: Omit --strict because notarized Zen.app ships com.apple.FinderInfo xattrs that --strict rejects.
  const verify = run(CODESIGN_BIN, ["--verify", "--verbose=3", bundle], CODESIGN_TIMEOUT_MS);
  if (verify.error || verify.status === null) return { status: "unavailable", detail: commandFailure(verify) };
  if (verify.status === 0) return { status: "valid" };

  const output = [verify.stderr, verify.stdout].filter(Boolean).join("\n");
  const lines = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const ownedSet = new Set(expected.owned.map((rel) => path.posix.normalize(rel.replaceAll("\\", "/"))));
  const customSet = new Set((expected.custom ?? []).map((rel) => path.posix.normalize(rel.replaceAll("\\", "/"))));

  let sawResourceSealHeader = false;
  let unrecognized = false;
  const reported = new Set<string>();

  for (const line of lines) {
    if (/^--(?:prepared|validated):/i.test(line)) continue;
    const sealMatch = /^(.+): a sealed resource is missing or invalid$/i.exec(line);
    if (sealMatch) {
      if (matchesBundleHeader(bundle, sealMatch[1])) sawResourceSealHeader = true;
      else unrecognized = true;
      continue;
    }
    if (/^In architecture:\s+[A-Za-z0-9_]+$/i.test(line)) continue;
    const fileMatch = /^(file (?:added|modified|missing)):\s*(.+)$/i.exec(line);
    if (fileMatch) {
      const kind = fileMatch[1].toLowerCase();
      if (kind === "file missing") {
        unrecognized = true;
        continue;
      }
      const rel = normalizeBundleRelative(bundle, fileMatch[2]);
      if (!rel) unrecognized = true;
      else reported.add(rel);
      continue;
    }
    unrecognized = true;
  }

  const files = [...reported];
  const allKnown = files.length > 0 && files.every((rel) => ownedSet.has(rel) || customSet.has(rel));
  if (sawResourceSealHeader && !unrecognized && allKnown) {
    // why: Confirm the main executable signature still verifies when resource hashes are excluded.
    const codeOnly = run(CODESIGN_BIN, ["--verify", "--ignore-resources", bundle], CODESIGN_TIMEOUT_MS);
    if (codeOnly.error || codeOnly.status === null) return { status: "unavailable", detail: commandFailure(codeOnly) };
    if (codeOnly.status === 0) {
      const hasCustom = files.some((rel) => customSet.has(rel) && !ownedSet.has(rel));
      return hasCustom ? { status: "custom-loader", files } : { status: "expected-loader", files };
    }
    return { status: "unexpected", detail: commandFailure(codeOnly) };
  }

  return { status: "unexpected", detail: commandFailure(verify) };
}

export function inspectMacBundle(
  dir: string,
  expected: ExpectedLoaderFiles,
  run: CommandRunner = defaultCommandRunner,
): MacBundleStatus | null {
  const bundle = macBundleRoot(dir);
  if (!bundle) return null;
  return {
    bundle,
    quarantine: inspectQuarantine(bundle, run),
    signature: inspectSignature(bundle, expected, run),
  };
}
