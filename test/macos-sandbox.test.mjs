import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import {
  MACOS_CHILD_FILES,
  childActorDir,
  childActorStatus,
  planMacChildFiles,
  syncMacChildActors,
} from "../dist/install.js";

const BROWSER_DIR = path.resolve("browser");

test("every module imported by browser/actors/*.mjs is listed in MACOS_CHILD_FILES in both install.ts and main.js", () => {
  const actorDir = path.join(BROWSER_DIR, "actors");
  const expected = new Set(["actors/ZenMcpChild.sys.mjs"]);
  for (const file of fs.readdirSync(actorDir)) {
    if (!file.endsWith(".mjs")) continue;
    const text = fs.readFileSync(path.join(actorDir, file), "utf8");
    for (const match of text.matchAll(/(?:load|new URL)\(\s*["'](\.[^"']+)["']/g)) {
      const resolved = path.posix.normalize(path.posix.join("actors", match[1]));
      if (!resolved.startsWith("..")) expected.add(resolved);
    }
  }
  const installSet = new Set(MACOS_CHILD_FILES);
  for (const rel of expected) {
    assert.ok(installSet.has(rel), `missing ${rel} from MACOS_CHILD_FILES in src/install.ts`);
    assert.ok(fs.existsSync(path.join(BROWSER_DIR, ...rel.split("/"))), `${rel} does not exist on disk`);
  }

  // why: Keep main.js's runtime sync list identical to install.ts's staged manifest.
  const mainSource = fs.readFileSync(path.join(BROWSER_DIR, "main.js"), "utf8");
  const listMatch = /const MACOS_CHILD_FILES = \[([\s\S]*?)\];/.exec(mainSource);
  assert.ok(listMatch, "MACOS_CHILD_FILES not found in browser/main.js");
  const mainList = [...listMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(mainList, [...MACOS_CHILD_FILES]);
});

test("macOS child actor staging writes real files, tracks version status, and syncs writable installs", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zen-mcp-macos-"));
  try {
    const browserDir = path.join(tmp, "Zen.app", "Contents", "Resources");
    fs.mkdirSync(path.join(browserDir, "defaults", "pref"), { recursive: true });
    fs.writeFileSync(path.join(browserDir, "application.ini"), "[App]\nName=Zen\n");
    fs.writeFileSync(
      path.join(browserDir, "defaults", "pref", "zen-mcp-prefs.js"),
      'pref("general.config.filename", "zen-mcp.cfg");\n',
    );
    fs.writeFileSync(path.join(browserDir, "zen-mcp.cfg"), "// skip\n// BEGIN zen-mcp\n// END zen-mcp\n");

    assert.equal(childActorStatus(browserDir, "0.3.0"), "missing");
    assert.equal(
      syncMacChildActors({ platform: "linux", browsers: [{ name: "Zen", dir: browserDir }], version: "0.3.0" }),
      0,
    );
    assert.equal(childActorStatus(browserDir, "0.3.0"), "missing");

    const updated = syncMacChildActors({
      platform: "darwin",
      browsers: [{ name: "Zen", dir: browserDir }],
      sourceDir: BROWSER_DIR,
      version: "0.3.0",
    });
    assert.equal(updated, 1);
    assert.equal(childActorStatus(browserDir, "0.3.0"), "current");
    assert.equal(childActorStatus(browserDir, "0.4.0"), "outdated");

    const staged = childActorDir(browserDir);
    for (const rel of MACOS_CHILD_FILES) {
      const full = path.join(staged, ...rel.split("/"));
      const stat = fs.lstatSync(full);
      assert.ok(stat.isFile() && !stat.isSymbolicLink(), `${rel} must be a real file inside the app bundle`);
    }
    const planned = planMacChildFiles(browserDir, BROWSER_DIR, "0.3.0");
    assert.equal(planned.length, MACOS_CHILD_FILES.length + 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("main.js maps resource://zenmcp-child/ to GreD/zen-mcp-child on Darwin and dirURI elsewhere", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zen-mcp-main-darwin-"));
  try {
    const grePath = path.join(tmp, "Zen.app", "Contents", "Resources");
    const stagedChild = path.join(grePath, "zen-mcp-child");
    fs.mkdirSync(path.join(stagedChild, "actors"), { recursive: true });
    fs.writeFileSync(path.join(stagedChild, "actors", "ZenMcpChild.sys.mjs"), "// staged\n");

    const makeFile = (p) => ({
      path: p,
      get leafName() {
        return path.basename(this.path);
      },
      get parent() {
        return makeFile(path.dirname(this.path));
      },
      get lastModifiedTime() {
        return fs.existsSync(this.path) ? fs.statSync(this.path).mtimeMs : 0;
      },
      get fileSize() {
        return fs.existsSync(this.path) ? fs.statSync(this.path).size : 0;
      },
      clone() {
        return makeFile(this.path);
      },
      append(part) {
        this.path = path.join(this.path, part);
      },
      exists() {
        return typeof this.path === "string" && this.path.length > 0 && fs.existsSync(this.path);
      },
      normalize() {},
      create() {
        fs.mkdirSync(this.path, { recursive: true });
      },
      remove() {
        fs.rmSync(this.path, { force: true });
      },
      copyTo(parentDir, name) {
        fs.copyFileSync(this.path, path.join(parentDir.path, name));
      },
    });

    const stub = () =>
      new Proxy(function () {}, {
        get(_t, key) {
          if (key === Symbol.toPrimitive) return () => "";
          if (key === Symbol.iterator) return function* () {};
          if (key === "then") return undefined;
          if (key === "exists") return () => false;
          return stub();
        },
        apply: () => stub(),
        construct: () => stub(),
      });

    // why: Some browser modules read Gecko globals at import time; install permissive stubs around loading them.
    const savedGlobals = {
      Services: globalThis.Services,
      ChromeUtils: globalThis.ChromeUtils,
      Components: globalThis.Components,
      Cc: globalThis.Cc,
      Ci: globalThis.Ci,
      Cu: globalThis.Cu,
      Cr: globalThis.Cr,
    };
    const modules = new Map();
    globalThis.Services = stub();
    globalThis.ChromeUtils = stub();
    globalThis.Components = stub();
    globalThis.Cc = stub();
    globalThis.Ci = stub();
    globalThis.Cu = stub();
    globalThis.Cr = stub();
    try {
      for (const name of fs.readdirSync(BROWSER_DIR)) {
        if (name.endsWith(".sys.mjs"))
          modules.set(name, await import(pathToFileURL(path.join(BROWSER_DIR, name)).href));
      }
    } finally {
      Object.assign(globalThis, savedGlobals);
    }

    const runForOs = (osName) => {
      const substitutions = new Map();
      const prefsWritten = new Map();
      let registeredActor = null;
      const resHandler = {
        QueryInterface: () => resHandler,
        setSubstitution: (name, uri) => substitutions.set(name, uri.spec ?? String(uri)),
      };
      const Services = new Proxy(
        {},
        {
          get(_t, key) {
            if (key === "appinfo") return { OS: osName, platformVersion: "136.0", name: "Zen", version: "1.26b" };
            if (key === "io")
              return {
                getProtocolHandler: () => resHandler,
                newURI: (spec) => ({ spec }),
                newFileURI: (file) => ({ spec: pathToFileURL(file.path).href }),
              };
            if (key === "dirsvc") return { get: () => makeFile(grePath) };
            if (key === "prefs")
              return {
                getStringPref: () => "",
                getDefaultBranch: () => ({ setStringPref: (k, v) => prefsWritten.set(k, v) }),
              };
            if (key === "wm") return { getEnumerator: () => [], getMostRecentWindow: () => null };
            if (key === "obs") return { addObserver() {}, removeObserver() {}, notifyObservers() {} };
            return stub();
          },
        },
      );
      const Cc = new Proxy(
        {},
        {
          get(_t, key) {
            if (key === "@mozilla.org/file/local;1") {
              return {
                createInstance: () => {
                  const f = makeFile("");
                  return Object.assign(f, { initWithPath: (p) => (f.path = p) });
                },
              };
            }
            return stub();
          },
        },
      );
      const ChromeUtils = new Proxy(
        {},
        {
          get(_t, key) {
            if (key === "importESModule") {
              return (url) => {
                const name = url.match(/^resource:\/\/zenmcp\/(.+?\.sys\.mjs)/)?.[1];
                return name && modules.has(name) ? modules.get(name) : stub();
              };
            }
            if (key === "registerWindowActor") {
              return (name, options) => {
                registeredActor = { name, options };
              };
            }
            return stub();
          },
        },
      );
      globalThis.Services = Services;
      globalThis.ChromeUtils = ChromeUtils;
      globalThis.Components = { classes: Cc, interfaces: stub(), utils: stub(), results: stub() };
      globalThis.Cc = Cc;
      globalThis.Ci = stub();
      globalThis.Cu = stub();
      globalThis.Cr = stub();
      try {
        const context = vm.createContext({
          Components: globalThis.Components,
          Cc,
          Ci: globalThis.Ci,
          Cu: globalThis.Cu,
          Cr: globalThis.Cr,
          Services,
          ChromeUtils,
          zenMcpDir: path.join(tmp, "data"),
          zenMcpName: "zen-mcp",
          zenMcpRunning: 1,
          zenMcpStop() {},
          console,
        });
        vm.runInContext(fs.readFileSync(path.join(BROWSER_DIR, "main.js"), "utf8"), context, { filename: "main.js" });
        context.zenMcpStop?.();
        return { substitutions, prefsWritten, registeredActor, error: context.zenMcpStartError };
      } finally {
        Object.assign(globalThis, savedGlobals);
      }
    };

    const darwin = runForOs("Darwin");
    assert.equal(darwin.error, undefined);
    assert.equal(darwin.substitutions.get("zenmcp-child"), pathToFileURL(stagedChild).href);
    assert.equal(darwin.prefsWritten.has("security.sandbox.content.read_path_whitelist"), false);
    assert.match(
      darwin.registeredActor.options.child.esModuleURI,
      /^resource:\/\/zenmcp-child\/actors\/ZenMcpChild\.sys\.mjs\?v=/,
    );
    assert.match(
      darwin.registeredActor.options.parent.esModuleURI,
      /^resource:\/\/zenmcp\/actors\/ZenMcpParent\.sys\.mjs\?v=/,
    );

    const linux = runForOs("Linux");
    assert.equal(linux.error, undefined);
    assert.equal(linux.substitutions.get("zenmcp-child"), linux.substitutions.get("zenmcp"));
    assert.equal(linux.prefsWritten.has("security.sandbox.content.read_path_whitelist"), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
