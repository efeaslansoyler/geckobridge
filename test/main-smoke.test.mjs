// why: Exercise real bridge setup while using permissive Gecko stubs that cannot validate runtime behavior.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

function stub() {
  return new Proxy(function () {}, {
    get(_target, key) {
      if (key === Symbol.toPrimitive) return () => "";
      if (key === Symbol.iterator) return function* () {};
      if (key === "then") return undefined; // why: Make the generic proxy stub non-thenable so awaiting it does not stall.
      if (key === "exists") return () => false;
      return stub();
    },
    apply: () => stub(),
    construct: () => stub(),
  });
}

const dir = new URL("../browser/", import.meta.url);
const observers = new Map();
const gecko = {
  Components: new Proxy(
    {},
    {
      get() {
        return stub();
      },
    },
  ),
  Services: new Proxy(
    {},
    {
      get(_target, key) {
        if (key === "wm") return { getEnumerator: () => [], getMostRecentWindow: () => null };
        if (key === "obs")
          return { addObserver: (fn, topic) => observers.set(topic, fn), removeObserver() {}, notifyObservers() {} };
        return stub();
      },
    },
  ),
};
gecko.Cc = gecko.Components.classes;
gecko.Ci = gecko.Components.interfaces;
gecko.Cu = gecko.Components.utils;
gecko.Cr = gecko.Components.results;

// why: Install Gecko globals before importing modules that read them at top level.
const modules = new Map();
gecko.ChromeUtils = new Proxy(
  {},
  {
    get(_target, key) {
      if (key !== "importESModule") return stub();
      return (url) => {
        const name = url.match(/^resource:\/\/geckobridge\/(.+?\.sys\.mjs)/)?.[1];
        if (!name) return stub();
        assert.ok(modules.has(name), `unknown module ${name}`);
        return modules.get(name);
      };
    },
  },
);
Object.assign(globalThis, gecko);
// why: Map Gecko resource imports to test stubs because Node cannot load resource URLs.
for (const name of fs.readdirSync(dir)) {
  if (name.endsWith(".sys.mjs")) modules.set(name, await import(new URL(name, dir)));
}

for (const legacySessionStore of [false, true]) {
  test(`main.js starts with the ${legacySessionStore ? "legacy" : "current"} SessionStore path`, () => {
    let importedLegacy = false;
    const ChromeUtils = Object.create(gecko.ChromeUtils, {
      importESModule: {
        value(url) {
          if (legacySessionStore && url === "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs")
            throw new Error("SessionStore is packaged under resource:///modules/sessionstore/ on this build");
          if (url === "resource:///modules/sessionstore/SessionStore.sys.mjs") importedLegacy = true;
          return gecko.ChromeUtils.importESModule(url);
        },
      },
    });
    const context = vm.createContext({
      ...gecko,
      ChromeUtils,
      geckoBridgeDir: "/geckobridge",
      geckoBridgeName: "geckobridge",
      console,
    });
    vm.runInContext(fs.readFileSync(new URL("main.js", dir), "utf8"), context, { filename: "main.js" });
    // why: Ignore fixture-induced config reads because the smoke test verifies startup wiring.
    assert.equal(context.geckoBridgeStartError, undefined);
    // why: Drive final-ui-startup because the no-window fixture cannot trigger it naturally.
    const startup = observers.get("final-ui-startup");
    assert.ok(startup, "start was not scheduled");
    startup();
    assert.equal(context.geckoBridgeStartError, undefined);
    assert.equal(context.geckoBridgeRunning, context.geckoBridgeVersion);
    context.geckoBridgeStop();
    assert.equal(importedLegacy, legacySessionStore);
  });
}

test("a reload with no browser window starts at once instead of waiting for startup", () => {
  observers.clear();
  const context = vm.createContext({
    ...gecko,
    geckoBridgeDir: "/geckobridge",
    geckoBridgeName: "geckobridge",
    console,
    geckoBridgeRunning: 1,
    geckoBridgeStop() {},
  });
  vm.runInContext(fs.readFileSync(new URL("main.js", dir), "utf8"), context, { filename: "main.js" });
  assert.equal(observers.has("final-ui-startup"), false);
  assert.equal(context.geckoBridgeRunning, context.geckoBridgeVersion);
  context.geckoBridgeStop();
});

test("a failed macOS reload binds the previous snapshot before registering its actor again", () => {
  const substitutions = new Map();
  const bindings = [];
  const resource = {
    QueryInterface: () => resource,
    setSubstitution: (name, uri) => substitutions.set(name, uri),
  };
  const snapshot = { spec: "file:///old/" };
  const io = Object.create(gecko.Services.io, {
    getProtocolHandler: { value: () => resource },
    newFileURI: { value: (file) => (file === snapshot ? file : { spec: "file:///bridge/" }) },
  });
  const Services = Object.create(gecko.Services, {
    appinfo: { value: { OS: "Darwin", platformVersion: "162.0", name: "Zen", version: "1.26b" } },
    io: { value: io },
    tm: { value: { dispatchToMainThread: (fn) => fn() } },
    scriptloader: {
      value: {
        loadSubScript() {
          resource.setSubstitution("geckobridge-child", { spec: "file:///failed/" });
          throw new Error("failed after binding the new snapshot");
        },
      },
    },
  });
  let commands;
  const ChromeUtils = Object.create(gecko.ChromeUtils, {
    importESModule: {
      value(url) {
        if (url.includes("/MacChild.sys.mjs")) return { macChildDirectory: () => snapshot };
        const mod = gecko.ChromeUtils.importESModule(url);
        if (url.includes("/BridgeUpdate.sys.mjs"))
          return {
            bridgeUpdate(ctx, reload) {
              commands = ctx.commands;
              return mod.bridgeUpdate(ctx, reload);
            },
          };
        return mod;
      },
    },
    registerWindowActor: {
      value(_name, spec) {
        bindings.push([substitutions.get("geckobridge-child").spec, spec.child.esModuleURI]);
      },
    },
  });
  const context = vm.createContext({
    ...gecko,
    Services,
    ChromeUtils,
    geckoBridgeDir: "/bridge",
    geckoBridgeRunning: 0,
    console,
  });
  vm.runInContext(fs.readFileSync(new URL("main.js", dir), "utf8"), context, { filename: "main.js" });
  assert.equal(context.geckoBridgeStartError, undefined);
  commands.reload();
  assert.match(context.geckoBridgeStartError, /failed after binding/);
  assert.deepEqual(
    bindings,
    Array(2).fill(["file:///old/", "resource://geckobridge-child/actors/GeckoBridgeChild.sys.mjs?v=1"]),
  );
  context.geckoBridgeStop();
});
