import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loaderBundleFiles } from "../src/install.ts";
import { inspectMacBundle, inspectQuarantine, inspectSignature } from "../src/mac-signing.ts";
import "./support/require-sandbox.ts";

assert.equal(process.platform, "darwin");

const flag = (name: string) => {
  const index = process.argv.indexOf(name);
  assert(index >= 0 && process.argv[index + 1], `Missing ${name}`);
  return process.argv[index + 1];
};

const original = fs.realpathSync(flag("--original"));
const sandboxCopy = fs.realpathSync(flag("--sandbox-copy"));
const sandboxResources = path.join(sandboxCopy, "Contents", "Resources");

function logCommand(label: string, file: string, args: string[]) {
  const start = Date.now();
  const res = spawnSync(file, args, { encoding: "utf8", timeout: 15000, env: { ...process.env, LC_ALL: "C" } });
  const elapsed = Date.now() - start;
  const output = [res.stderr, res.stdout].filter(Boolean).join("\n").trim();
  console.log(`[${label}] exit=${res.status} (${elapsed}ms)${output ? `\n${output}` : ""}`);
}

console.log(`Checking original bundle: ${original}`);
logCommand("original codesign --strict", "/usr/bin/codesign", ["--verify", "--strict", "--verbose=3", original]);
logCommand("original codesign (non-strict)", "/usr/bin/codesign", ["--verify", "--verbose=3", original]);
const origSig = inspectSignature(original, { owned: [], custom: [] });
console.log("original inspectSignature:", JSON.stringify(origSig));
logCommand("original spctl", "/usr/sbin/spctl", ["--assess", "--type", "execute", "--verbose=4", original]);
logCommand("original syspolicy_check", "/usr/bin/syspolicy_check", ["distribution", original]);
assert.deepEqual(
  origSig,
  { status: "valid" },
  `Expected original bundle to verify cleanly: ${JSON.stringify(origSig)}`,
);

console.log(`Checking sandbox copy: ${sandboxCopy}`);
logCommand("sandbox codesign", "/usr/bin/codesign", ["--verify", "--strict", "--verbose=3", sandboxCopy]);
logCommand("sandbox codesign --deep", "/usr/bin/codesign", [
  "--verify",
  "--deep",
  "--strict",
  "--verbose=3",
  sandboxCopy,
]);
logCommand("sandbox spctl", "/usr/sbin/spctl", ["--assess", "--type", "execute", "--verbose=4", sandboxCopy]);
logCommand("sandbox syspolicy_check", "/usr/bin/syspolicy_check", ["distribution", sandboxCopy]);

const expected = loaderBundleFiles(sandboxResources);
assert.equal(expected.owned.length, 2, JSON.stringify(expected));
const mac = inspectMacBundle(sandboxResources, expected);
assert(mac, "macBundleRoot failed for sandbox copy");
assert.equal(mac.quarantine.status, "none", JSON.stringify(mac.quarantine));
assert.equal(mac.signature.status, "expected-loader", JSON.stringify(mac.signature));

const doctorRun = spawnSync(process.execPath, ["src/cli.ts", "doctor", "--browser", sandboxResources], {
  encoding: "utf8",
  env: { ...process.env, LANG: "en_US.UTF-8" },
  timeout: 30000,
});
console.log(doctorRun.stdout);
if (doctorRun.stderr) console.error(doctorRun.stderr);
assert.equal(doctorRun.status, 0, `doctor exited with ${doctorRun.status}`);
assert.match(doctorRun.stdout, /app bundle seal modified \(consistent with the GeckoBridge loader\)/);

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "gb-mac-signing-"));
try {
  const mutated = path.join(tempRoot, path.basename(sandboxCopy));
  execFileSync("ditto", [sandboxCopy, mutated]);
  fs.writeFileSync(path.join(mutated, "Contents", "Resources", "unexpected-probe.txt"), "probe\n");
  const mutatedSig = inspectSignature(fs.realpathSync(mutated), expected);
  assert.equal(mutatedSig.status, "unexpected", JSON.stringify(mutatedSig));

  const quarantineApp = path.join(tempRoot, "Quarantine Test.app");
  const quarantineResources = path.join(quarantineApp, "Contents", "Resources");
  fs.mkdirSync(path.join(quarantineResources, "defaults", "pref"), { recursive: true });
  fs.writeFileSync(path.join(quarantineResources, "application.ini"), "[App]\nName=QuarantineTest\n");
  const realApp = fs.realpathSync(quarantineApp);

  execFileSync("/usr/bin/xattr", [
    "-w",
    "com.apple.quarantine",
    "0081;675f1a2b;Safari;00000000-0000-0000-0000-000000000000",
    realApp,
  ]);
  assert.deepEqual(inspectQuarantine(realApp), { status: "pending", flags: "0081" });

  const blockedInstall = spawnSync(process.execPath, ["src/cli.ts", "install", "--browser", quarantineResources], {
    encoding: "utf8",
    env: { ...process.env, LANG: "en_US.UTF-8" },
    timeout: 15000,
  });
  assert.notEqual(blockedInstall.status, 0, blockedInstall.stdout);
  assert.match(blockedInstall.stderr, /Gatekeeper approval/);
  assert.equal(fs.existsSync(path.join(quarantineResources, "geckobridge.cfg")), false);

  execFileSync("/usr/bin/xattr", [
    "-w",
    "com.apple.quarantine",
    "00c1;675f1a2b;Safari;00000000-0000-0000-0000-000000000000",
    realApp,
  ]);
  assert.deepEqual(inspectQuarantine(realApp), { status: "approved", flags: "00c1" });

  execFileSync("/usr/bin/xattr", ["-d", "com.apple.quarantine", realApp]);
  assert.deepEqual(inspectQuarantine(realApp), { status: "none" });
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log("✓ macOS signing and quarantine checks passed");
