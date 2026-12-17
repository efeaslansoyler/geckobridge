import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

test("compatibility results require exactly one artifact per browser and OS", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "compat-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const input = path.join(dir, "results");
  mkdirSync(input);
  const output = path.join(dir, "matrix.json");
  const merge = () =>
    spawnSync(process.execPath, ["scripts/compat-ci.ts", "merge", "--in", input, "--out", output], {
      encoding: "utf8",
    });

  const platforms = ["linux", "windows", "macos"];
  for (const browser of ["zen", "firefox", "firefox-esr", "librewolf", "floorp", "waterfox"]) {
    for (const os of platforms) {
      const entry = { browser, os, status: "pass" };
      writeFileSync(path.join(input, os + "-" + browser + ".json"), JSON.stringify(entry));
    }
  }
  const complete = merge();
  assert.equal(complete.status, 0, complete.stderr);
  const { entries, summary } = JSON.parse(readFileSync(output, "utf8"));
  assert.deepEqual(summary, { passed: 18, failed: 0, total: 18 });
  assert.deepEqual(
    entries.slice(0, 3).map((entry) => entry.os),
    platforms,
  );

  const file = path.join(input, "macos-zen.json");
  rmSync(file);
  const missing = merge();
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /macos\/zen/);

  writeFileSync(file, readFileSync(path.join(input, "windows-zen.json")));
  const duplicate = merge();
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /windows\/zen/);
});
