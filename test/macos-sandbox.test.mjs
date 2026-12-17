import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { MACOS_CHILD_FILES, macChildDirectory } from "../browser/MacChild.sys.mjs";
import { removeMacChildren, syncBrowserFiles } from "../dist/install.js";
import { childActorStatus, stageMacChild } from "../dist/mac-child.js";
import { VERSION } from "../dist/paths.js";

function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "mac-child-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const source = path.join(home, "data", "geckobridge");
  const root = path.join(home, "Library", "Application Support", "geckobridge", "Extensions", "child");
  const browser = path.join(home, "Custom.app", "Contents", "Resources");
  fs.mkdirSync(path.join(browser, "defaults", "pref"), { recursive: true });
  fs.writeFileSync(path.join(browser, "application.ini"), "[App]\nName=Custom\n");
  function loader() {
    fs.writeFileSync(
      path.join(browser, "defaults", "pref", "geckobridge-prefs.js"),
      'pref("general.config.filename", "geckobridge.cfg");\n',
    );
    fs.writeFileSync(path.join(browser, "geckobridge.cfg"), "// skip\n// BEGIN geckobridge\n// END geckobridge\n");
  }
  for (const file of MACOS_CHILD_FILES) {
    fs.mkdirSync(path.dirname(path.join(source, file)), { recursive: true });
    fs.writeFileSync(path.join(source, file), file);
  }
  fs.writeFileSync(path.join(source, ".version"), "0.0.1\n");
  return { home, root, source, browser, loader };
}

test("the shared manifest contains the entire child import closure, including lazy React and axe", () => {
  const files = new Set(["actors/GeckoBridgeChild.sys.mjs"]);
  for (const file of files) {
    if (!file.endsWith(".mjs")) continue;
    const text = fs.readFileSync(path.join("browser", file), "utf8");
    for (const match of text.matchAll(/(?:load\(|new URL\(|from )\s*["'](\.[^"']+)["']/g))
      files.add(path.posix.join(path.posix.dirname(file), match[1]));
  }
  assert.equal(files.size, 13);
  assert.deepEqual([...MACOS_CHILD_FILES].sort(), [...files].sort());
});

test("missing helpers and same-size edits require complete new generations", (t) => {
  const { source, root } = fixture(t);
  const status = () => childActorStatus(source, "dev", root);
  assert.equal(status(), "missing");
  stageMacChild(source, "dev", root);
  const original = path.join(root, fs.readdirSync(root)[0]);
  for (const file of MACOS_CHILD_FILES) assert(fs.lstatSync(path.join(original, file)).isFile());
  assert.equal(status(), "current");
  assert.equal(childActorStatus(source, "0.0.1", root), "outdated");
  const helper = "actors/PageReader.sys.mjs";
  const file = path.join(source, helper);
  const { mtime } = fs.statSync(file);
  fs.writeFileSync(file, helper.toUpperCase());
  fs.utimesSync(file, mtime, mtime);
  assert.equal(status(), "outdated");
  stageMacChild(source, "dev", root);
  assert.equal(status(), "current");
  assert.equal(fs.readFileSync(path.join(original, helper), "utf8"), helper);
  const updated = fs
    .readdirSync(root)
    .map((name) => path.join(root, name))
    .find((dir) => dir !== original);
  fs.unlinkSync(path.join(updated, helper));
  assert.equal(status(), "outdated");
  fs.unlinkSync(path.join(source, "vendor/axe.min.js"));
  assert.throws(() => stageMacChild(source, "next", root), /axe.min.js/);
  assert.equal(fs.readdirSync(root).length, 2);
  assert.equal(fs.readFileSync(path.join(original, ".version"), "utf8"), "dev\n");
});

test("pending sync leaves the active generation intact for new content processes and rollback", async (t) => {
  const { source, root } = fixture(t);
  stageMacChild(source, "0.0.1", root);
  const localFile = (file) => ({
    path: file,
    leafName: path.basename(file),
    exists: () => fs.existsSync(file),
    isFile: () => fs.lstatSync(file).isFile(),
    isDirectory: () => fs.lstatSync(file).isDirectory(),
    isSymlink: () => fs.lstatSync(file).isSymbolicLink(),
    get directoryEntries() {
      return fs.readdirSync(file).map((name) => localFile(path.join(file, name)));
    },
  });
  const readTextFile = (file) => fs.readFileSync(file.path, "utf8");
  const activate = (version) => macChildDirectory({ root, dir: source, version, localFile, readTextFile });
  const active = activate("0.0.1");
  const helper = "ReactInspect.sys.mjs";
  await syncBrowserFiles({
    installed: "0.0.1",
    copy: () => {
      fs.writeFileSync(path.join(source, helper), "updated");
      stageMacChild(source, VERSION, root);
    },
    request: async (tool, args) => {
      assert.equal(tool, "ping");
      assert.equal(args.sync, VERSION);
      assert.equal(fs.readFileSync(path.join(active.path, helper), "utf8"), helper);
      return [];
    },
  });
  const next = activate(VERSION);
  assert.notEqual(next.path, active.path);
  assert.equal(fs.readFileSync(path.join(next.path, helper), "utf8"), "updated");
  assert.equal(fs.readFileSync(path.join(active.path, helper), "utf8"), helper);
});

test("doctor checks a custom browser only with its loader and compares the installed version", (t) => {
  const { home, browser, loader, source, root } = fixture(t);
  function doctor() {
    const run = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
      import { doctor } from "./dist/doctor.js";
      import { browserResolver } from "./dist/instances.js";
      Object.defineProperty(process,"platform",{value:"darwin"});
      browserResolver.flags = {browser:process.env.TEST_BROWSER};
      await doctor();
    `,
      ],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          HOME: home,
          USERPROFILE: home,
          LANG: "en_US.UTF-8",
          XDG_DATA_HOME: path.dirname(source),
          XDG_CONFIG_HOME: home,
          XDG_RUNTIME_DIR: home,
          GECKOBRIDGE_SOCKET: path.join(home, "missing.sock"),
          TEST_BROWSER: browser,
        },
      },
    );
    assert.match(run.stdout, /Custom/, run.stderr);
    return run.stdout;
  }
  assert.doesNotMatch(doctor(), /macOS content actor/);
  assert.doesNotMatch(doctor(), /app signature|app bundle seal|macOS quarantine/);
  loader();
  const withLoader = doctor();
  assert.match(withLoader, /macOS content actor.*0\.0\.1/);
  if (process.platform !== "darwin") assert.match(withLoader, /could not verify macOS app signature/);
  stageMacChild(source, "0.0.1", root);
  const stagedOut = doctor();
  assert.doesNotMatch(stagedOut, /macOS content actor/);
  assert.match(stagedOut, /\n1 problem\(s\)\./);
  fs.unlinkSync(path.join(root, fs.readdirSync(root)[0], "vendor", "axe.min.js"));
  assert.match(doctor(), /macOS content actor/);
});

test("uninstall leaves unrelated files and legacy directories without an owned loader alone", (t) => {
  const { home, root, source, browser, loader } = fixture(t);
  function uninstall() {
    const run = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
      import { uninstall } from "./dist/install.js";
      Object.defineProperty(process, "platform", {value: "darwin"});
      await uninstall(["--browser",process.env.TEST_BROWSER]);
    `,
      ],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          HOME: home,
          USERPROFILE: home,
          XDG_DATA_HOME: path.dirname(source),
          TEST_BROWSER: browser,
        },
      },
    );
    assert.equal(run.status, 0, run.stderr);
  }
  stageMacChild(source, "dev", root);
  const staged = path.join(root, fs.readdirSync(root)[0]);
  fs.writeFileSync(path.join(staged, "keep"), "user file");
  fs.mkdirSync(path.join(root, "unrelated"));
  removeMacChildren(root);
  assert.deepEqual(fs.readdirSync(staged), ["keep"]);
  assert(fs.existsSync(path.join(root, "unrelated")));
  const legacy = path.join(browser, "geckobridge-child");
  fs.cpSync(source, legacy, { recursive: true });
  fs.writeFileSync(path.join(legacy, "keep"), "unrelated");
  fs.writeFileSync(path.join(browser, "geckobridge.cfg"), "// unrelated");
  uninstall();
  assert.equal(fs.readFileSync(path.join(browser, "geckobridge.cfg"), "utf8"), "// unrelated");
  assert(fs.existsSync(path.join(legacy, ".version")));
  loader();
  uninstall();
  assert.deepEqual(fs.readdirSync(legacy), ["keep"]);
});

test("a linked helper directory cannot be reused as a Seatbelt-readable generation", (t) => {
  const { source, root } = fixture(t);
  stageMacChild(source, "dev", root);
  const dir = path.join(root, fs.readdirSync(root)[0]);
  const vendor = path.join(dir, "vendor");
  fs.renameSync(vendor, path.join(dir, "old-vendor"));
  fs.symlinkSync(path.join(source, "vendor"), vendor, process.platform === "win32" ? "junction" : "dir");
  assert.equal(childActorStatus(source, "dev", root), "outdated");
  stageMacChild(source, "dev", root);
  assert.equal(childActorStatus(source, "dev", root), "current");
  removeMacChildren(root);
  assert(fs.existsSync(path.join(source, "vendor/axe.min.js")));
});
