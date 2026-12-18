import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { parseConfig, parsePermissions, examplePermissions } from "../browser/Policy.sys.mjs";
import {
  configSchema,
  normalizeConfig,
  renderConfig,
  unknownConfigKeys,
  siteOverride,
  parseShortcut,
  matchesShortcut,
} from "../browser/SiteRules.sys.mjs";
import { callTimeout } from "../dist/tools.js";
import { bridgeContext, testCall } from "./support/bridge.mjs";

const schema = JSON.parse(fs.readFileSync(new URL("../config.schema.json", import.meta.url), "utf8"));

test("the shipped schema and commented config share defaults and round-trip JSONC", () => {
  assert.deepEqual(schema, configSchema);
  assert.deepEqual(schema.properties.ui.properties.layout.enum, ["island", "corner", "sidebar"]);
  const defaults = normalizeConfig();
  assert.deepEqual(defaults, {
    mode: "auto",
    browser: null,
    profile: null,
    browserMode: "together",
    launch: "ask",
    workspace: null,
    container: null,
    sites: { mode: "blocklist", blocklist: [], allowlist: [], overrides: {} },
    language: "auto",
    ui: { layout: "island" },
    notifications: { enabled: true, when: "background" },
    shortcuts: { stop: "Ctrl+Shift+Escape", pick: "Ctrl+Shift+F" },
    timeouts: { approvalSeconds: 120 },
    activity: { enabled: true, maxSizeMB: 5 },
  });
  const raw = parseConfig(`{/* user */ "workspace":"x // /* ,} ,]", "notifications":{"enabld":false,}, "typo":42,}`);
  const config = normalizeConfig(raw);
  const text = renderConfig(config, raw);
  assert.equal(config.workspace, "x // /* ,} ,]");
  assert.deepEqual(normalizeConfig(parseConfig(text)), config);
  assert.equal(parseConfig(text).$schema, "./config.schema.json");
  assert.deepEqual(unknownConfigKeys(parseConfig(text)), ["notifications.enabld", "typo"]);
  assert.equal(renderConfig(config, parseConfig(text)), text);
  for (const field of Object.values(schema.properties)) {
    assert(text.includes("// " + field.description));
    for (const child of Object.values(field.properties ?? {})) assert(text.includes("// " + child.description));
  }
  assert.throws(() => parseConfig("{} /*"), /Unterminated/);
});

test("nested config validates types, enums, ranges and domain overrides", () => {
  for (const bad of [
    null,
    [],
    { mode: "oops" },
    { browser: 42 },
    { language: "de" },
    { ui: { layout: "left" } },
    { launch: "default" },
    { notifications: { enabled: 0 } },
    { notifications: { when: "never" } },
    { activity: { enabled: null } },
    { activity: { maxSizeMB: 0 } },
    { activity: { maxSizeMB: 51 } },
    { timeouts: { approvalSeconds: 14 } },
    { timeouts: { approvalSeconds: 601 } },
    { timeouts: { approvalSeconds: 15.1 } },
    { sites: { overrides: [] } },
    { sites: { overrides: { a: "custom" } } },
    { sites: { overrides: { "file:///a": "ask" } } },
    { sites: { mode: "allow" } },
    { shortcuts: { stop: "Ctrl++K" } },
  ])
    assert.throws(() => normalizeConfig(bad), JSON.stringify(bad));
  for (const [approvalSeconds, maxSizeMB] of [
    [15, 1],
    [600, 50],
  ]) {
    const config = normalizeConfig({ timeouts: { approvalSeconds }, activity: { maxSizeMB } });
    assert.equal(config.timeouts.approvalSeconds, approvalSeconds);
    assert.equal(config.activity.maxSizeMB, maxSizeMB);
  }
  const raw = { sites: { overrides: { "*.EXAMPLE.com": "ask", "https://App.Example.com/abc": "auto" } } };
  const { sites } = normalizeConfig(raw);
  assert.deepEqual(unknownConfigKeys(raw), []);
  assert.deepEqual(siteOverride("foo.APP.example.com.", sites), { domain: "app.example.com", mode: "auto" });
  assert.equal(siteOverride("sub.example.com", sites).mode, "ask");
  assert.equal(siteOverride("notexample.com", sites), null);
});

test("shortcuts require exact modifiers, accept aliases, and can be disabled", () => {
  for (const combo of ["Control+Shift+F", "ctrl + SHIFT + f"]) {
    assert(matchesShortcut({ ctrlKey: true, shiftKey: true, key: "f" }, combo));
    assert(!matchesShortcut({ ctrlKey: true, shiftKey: true, key: "F", altKey: true }, combo));
    assert(!matchesShortcut({ ctrlKey: true, key: "f" }, combo));
  }
  for (const alias of ["Meta", "Cmd", "Super"])
    assert(matchesShortcut({ metaKey: true, key: "Escape" }, alias + "+Esc"));
  assert(matchesShortcut({ altKey: true, key: "s" }, "Option+S"));
  for (const combo of ["", null]) {
    assert.equal(normalizeConfig({ shortcuts: { stop: combo } }).shortcuts.stop, null);
    assert(!matchesShortcut({ ctrlKey: true, shiftKey: true, key: "Escape" }, combo));
  }
  for (const bad of ["F", "Cmd+", "Meta+Cmd+A", "Ctrl+Shift", "Ctrl+NoSuchKey", "Foo+K", true])
    assert.throws(() => parseShortcut(bad), /shortcut/);
});

test("browser switches between files even at identical timestamps and retains unknown keys on write", () => {
  const files = new Map([["legacy", '{//old\n"language":"tr","notifications":{"enabld":true}}']]);
  let revealed;
  const ctx = bridgeContext({
    configPath: "primary",
    legacyConfigPath: "legacy",
    localFile: (path) => ({
      path,
      exists: () => files.has(path),
      lastModifiedTime: 1,
      fileSize: 100,
      reveal() {
        revealed = path;
      },
    }),
    readTextFile: (file) => files.get(file.path),
    writeTextFile: (file, text) => files.set(file.path, text),
  });
  assert.equal(ctx.readConfig().language, "tr");
  files.set("primary", '{"language":"en"}');
  assert.equal(ctx.readConfig().language, "en");
  files.delete("primary");
  ctx.showConfig();
  assert.equal(revealed, "primary");
  assert.equal(ctx.readConfig().language, "tr");
  assert.equal(parseConfig(files.get("primary")).notifications.enabld, true);
  assert.match(files.get("primary"), /\/\/ .*Default:/);
  files.delete("primary");
  files.delete("legacy");
  ctx.showConfig();
  assert.deepEqual(normalizeConfig(parseConfig(files.get("primary"))), normalizeConfig());
});

test("activity obeys live enable and rotation settings", () => {
  const config = normalizeConfig({ activity: { enabled: false, maxSizeMB: 1 } });
  const events = [];
  const ctx = bridgeContext({
    readConfig: () => config,
    localFile: () => ({ exists: () => true, fileSize: 1048576, moveTo: (_, name) => events.push(name) }),
    writeTextFile: (_, text) => events.push(JSON.parse(text)),
  });
  ctx.logActivity({ tool: "read_page" });
  assert.deepEqual(events, []);
  config.activity.enabled = true;
  ctx.logActivity({ tool: "read_page" });
  config.activity.maxSizeMB = 2;
  ctx.logActivity({ tool: "navigate" });
  assert.deepEqual(events, ["activity.1.jsonl", { tool: "read_page" }, { tool: "navigate" }]);
});

test("notification focus, disable and always modes and live approval timeouts", async (t) => {
  const config = normalizeConfig();
  const win = {};
  const browser = { ownerDocument: { defaultView: win } };
  const shown = [],
    waits = [];
  const ctx = bridgeContext({
    readConfig: () => config,
    setTimeout: (fn, ms) => {
      waits.push(ms);
      queueMicrotask(fn);
    },
  });
  const globals = {
    Services: { focus: { activeWindow: win } },
    Components: {
      Constructor: () =>
        class {
          constructor(options) {
            Object.assign(this, options);
          }
        },
    },
    Cc: { "@mozilla.org/alerts-service;1": { getService: () => ({ showAlert: (alert) => shown.push(alert.text) }) } },
    Ci: {},
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]));
    globalThis[key] = value;
  }
  const call = testCall(ctx);
  const notify = () => ctx.notifyAsk(browser, "approve?", call.agent);
  assert.equal(notify(), false);
  config.notifications.when = "always";
  assert.equal(notify(), true);
  config.notifications.when = "background";
  globalThis.Services.focus.activeWindow = null;
  assert.equal(notify(), true);
  config.notifications.enabled = false;
  assert.equal(notify(), false);
  assert.deepEqual(shown, ["approve?", "approve?"]);
  for (const timeout of [120, 15, 600]) {
    config.timeouts.approvalSeconds = timeout;
    assert.equal(await ctx.askIsland(call, browser, "approval", "?", {}), "timeout");
  }
  await ctx.askIsland(call, browser, "approval", "?", {}, 30);
  assert.deepEqual(waits, [120000, 15000, 600000, 30000]);
});

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "gb config-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "geckobridge");
  const file = path.join(dir, "config.jsonc");
  const legacy = path.join(dir, "config.json");
  const env = {
    ...process.env,
    HOME: root,
    USERPROFILE: root,
    XDG_CONFIG_HOME: root,
    XDG_RUNTIME_DIR: root,
    XDG_DATA_HOME: root,
    XDG_STATE_HOME: root,
    LC_ALL: "en",
    GECKOBRIDGE_SOCKET: path.join(root, "missing.sock"),
  };
  const run = (args, options = {}) =>
    spawnSync(process.execPath, args, { env: { ...env, ...options }, encoding: "utf8" });
  const command = (...args) => run(["dist/cli.js", "config", ...args]);
  function cli(...args) {
    const result = command(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  return { root, dir, file, legacy, run, command, cli };
}

test("install generates a default only when needed and refreshes the editor schema", (t) => {
  const { dir, file, legacy, run } = fixture(t);
  const install = () =>
    assert.equal(
      run(["--input-type=module", "-e", 'import {installConfig} from "./dist/config-file.js";installConfig()']).status,
      0,
    );
  install();
  assert.equal(fs.readFileSync(file, "utf8"), renderConfig(normalizeConfig()));
  const css = path.join(dir, "user.css");
  assert.match(fs.readFileSync(css, "utf8"), /--geckobridge-surface/);
  const theme = ":root { --geckobridge-surface: #16162a; }";
  fs.writeFileSync(css, theme);
  const localSchema = path.join(dir, "config.schema.json");
  fs.writeFileSync(localSchema, "{}");
  fs.renameSync(file, legacy);
  install();
  assert(!fs.existsSync(file));
  assert.equal(fs.readFileSync(css, "utf8"), theme);
  assert.deepEqual(JSON.parse(fs.readFileSync(localSchema)), schema);
  fs.writeFileSync(file, '{"mode":"ask"}');
  install();
  assert.equal(fs.readFileSync(file, "utf8"), '{"mode":"ask"}');
});

test("CLI init, path, JSON, scalar edits, site rules, validation and reset", (t) => {
  const { file, cli, command } = fixture(t);
  assert.equal(cli("path"), file);
  cli("init");
  assert.match(command("init").stderr, /--reset/);
  assert.deepEqual(JSON.parse(cli("--json")), normalizeConfig());
  for (const [key, value] of [
    ["ui.layout", "corner"],
    ["ui.layout", "sidebar"],
    ["activity.enabled", "false"],
    ["activity.maxSizeMB", "50"],
    ["timeouts.approvalSeconds", "15"],
    ["notifications.when", "always"],
    ["shortcuts.pick", "Meta+Shift+K"],
    ["shortcuts.stop", "null"],
    ["workspace", "My space"],
    ["launch", "deny"],
  ]) {
    cli("set", key, value);
    assert.equal(cli("get", key), value);
  }
  assert.match(cli(), /^ui\.layout: sidebar$/m);
  cli("site", "rule", "*.Example.com", "ask");
  cli("site", "rule", "app.example.com", "auto");
  assert.deepEqual(JSON.parse(cli("get", "sites.overrides")), { "example.com": "ask", "app.example.com": "auto" });
  cli("site", "rule", "app.example.com", "clear");
  const sites = cli("site");
  assert.match(sites, /^sites: /m);
  assert.doesNotMatch(sites, /^browser:/m);
  assert.deepEqual(JSON.parse(cli("get", "sites.overrides")), { "example.com": "ask" });
  const before = fs.readFileSync(file, "utf8");
  for (const args of [
    ["set", "ui.layout", "bottom"],
    ["set", "activity.enabled", "yes"],
    ["set", "timeouts.approvalSeconds", "1"],
    ["set", "__proto__.x", "bad"],
    ["get", "sites.typo"],
    ["site", "rule", "example.com", "custom"],
  ])
    assert.notEqual(command(...args).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), before);
  fs.writeFileSync(file, "{");
  assert.notEqual(command("--json").status, 0);
  cli("init", "--reset");
  assert.deepEqual(JSON.parse(cli("--json")), normalizeConfig());
});

test("named config commands preserve their output, reset words and validation", (t) => {
  const { cli, command } = fixture(t);
  assert.equal(cli("launch"), "launch: ask");
  assert.equal(cli("launch", "deny"), "✓ launch: deny");
  assert.equal(cli("browser-mode"), "browserMode: together");
  assert.equal(cli("browser-mode", "scratch"), "✓ browserMode: scratch");
  assert.equal(cli("mode", "ask"), "✓ mode: ask (Agent asks before every action)");
  assert.equal(cli("workspace", "My", "space"), "✓ workspace: My space");
  assert.equal(cli("container", "null"), "✓ container: null");
  assert.equal(JSON.parse(cli("--json")).container, "null");
  assert.equal(cli("workspace", "current"), "✓ workspace: the space you're in");
  assert.equal(cli("container", "off"), "✓ container: off (agent tabs use your logins unless asked otherwise)");
  const config = JSON.parse(cli("--json"));
  assert.deepEqual(config, { ...normalizeConfig(), launch: "deny", browserMode: "scratch", mode: "ask" });
  for (const args of [
    ["launch", "allow", "extra"],
    ["browser-mode", "invalid"],
    ["mode", "custom"],
    ["workspace"],
    ["container", " "],
  ])
    assert.equal(command(...args).status, 1);
  assert.deepEqual(JSON.parse(cli("--json")), config);
});

test("legacy JSONC, locale precedence, deprecated launch and typo warnings in config and doctor", (t) => {
  const { dir, file, legacy, run, cli, command } = fixture(t);
  fs.mkdirSync(dir);
  fs.writeFileSync(legacy, '{/*old*/"language":"tr","sites":{"typo":[]}, "mod":"ask",}');
  assert.equal(cli("path"), legacy);
  assert.match(cli(), /Kullanım/);
  cli("set", "language", "en");
  assert.equal(cli("path"), file);
  assert.equal(parseConfig(fs.readFileSync(file, "utf8")).mod, "ask");
  assert.match(run(["dist/cli.js", "config"], { LC_ALL: "tr" }).stdout, /Usage/);
  const output = command("--json");
  assert.equal(JSON.parse(output.stdout).language, "en");
  assert.match(output.stderr, /⚠ .*sites.typo/);
  assert.match(command().stderr, /⚠ .*mod/);
  const old = '{"rules":{"browser.launch":"deny","navigate":"ask"}}';
  fs.writeFileSync(path.join(dir, "permissions.jsonc"), old);
  assert.deepEqual(parsePermissions(old), { base: "auto", rules: { navigate: "ask" }, deprecatedLaunch: true });
  assert(!examplePermissions().includes("browser.launch"));
  assert.match(command("permissions").stderr, /⚠ .*browser.launch.*launch.*config.jsonc/);
  const doctor = run(["dist/cli.js", "doctor"]);
  assert.match(doctor.stderr, /⚠ .*browser.launch/);
  assert.match(doctor.stderr, /⚠ .*sites.typo/);
  cli("set", "language", "auto");
  assert.match(run(["dist/cli.js", "config"], { LC_ALL: "tr" }).stdout, /Kullanım/);
});

test("config edit uses VISUAL before EDITOR and validates the saved file", (t) => {
  const { file, root, run } = fixture(t);
  const editor = path.join(root, "editor.cjs");
  fs.writeFileSync(editor, 'require("node:fs").writeFileSync(process.argv[2], process.env.SAVED)');
  const edit = (SAVED) =>
    run(["dist/cli.js", "config", "edit"], { VISUAL: `node "${editor}"`, EDITOR: "nonexistent", SAVED });
  assert.match(edit('{"typo":true}').stderr, /⚠ .*typo/);
  assert.match(edit('{"language":"bad"}').stderr, /language/);
  assert.match(edit("{").stderr, /Invalid config JSON/);
  assert.equal(edit('{"language":"tr"}').status, 0);
  assert.equal(parseConfig(fs.readFileSync(file, "utf8")).language, "tr");
});

test("MCP deadlines cover long approvals including batches and separate extension prompts", () => {
  const args = { tabId: 1 };
  assert(callTimeout("form_input", args, 600) > 600000);
  assert(callTimeout("extensions", { ...args, action: "open" }, 600) > 1200000);
  assert(
    callTimeout(
      "browser_batch",
      {
        actions: [
          { name: "form_input", input: args },
          { name: "clipboard", input: args },
        ],
      },
      600,
    ) > 1200000,
  );
  assert(callTimeout("request_tab", { ...args, timeout: 20 }, 600) < 600000);
});
