import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { legacyChannelArgs, channelArgs } from "../dist/claude.js";
import { configureCodexHooks, legacyCodexHooksInstalled } from "../dist/codex-hooks.js";
import { configureClaudeHook, configureAntigravityHook, hooksCommand, hookCommand } from "../dist/hooks.js";
import { hasLegacyLoader, legacyLoader, removeLegacyMacChildren } from "../dist/install.js";
import { legacyFindings } from "../dist/legacy.js";
import { configureOpenCodePlugin, legacyOpenCodePluginInstalled, openCodePluginInstalled } from "../dist/opencode.js";
import { refreshSkills, removeLegacySkills, skillCommand, skillStatus, skillTargets } from "../dist/skill.js";

const tmp = (t, prefix = "legacy-") => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const quiet = (fn) => {
  const log = console.log;
  console.log = () => {};
  try {
    return fn();
  } finally {
    console.log = log;
  }
};
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

const LEGACY_BLOCK = `// BEGIN zen-mcp: loads zen-browser-mcp (browser bridge for AI agents). Remove with \`zen-browser-mcp uninstall\`.
try { Services.scriptloader.loadSubScript("resource://zenmcp/main.js", { zenMcpDir: "x" }); } catch (e) {}
// END zen-mcp
`;
const LEGACY_PREFS = `// zen-mcp: loads zen-mcp.cfg (autoconfig). Remove with \`zen-browser-mcp uninstall\`.
pref("general.config.filename", "zen-mcp.cfg");
pref("general.config.obscure_value", 0);
pref("general.config.sandbox_enabled", false);
`;

function browserDir(t, setup) {
  const dir = tmp(t, "legacy-browser-");
  write(path.join(dir, "application.ini"), "[App]\nName=Custom\n");
  setup?.(dir);
  return dir;
}
const standaloneLoader = (dir) => {
  write(path.join(dir, "defaults/pref/zen-mcp-prefs.js"), LEGACY_PREFS);
  write(path.join(dir, "zen-mcp.cfg"), `// zen-mcp autoconfig (the first line is skipped)\n${LEGACY_BLOCK}`);
};
const sharedLoader = (dir) => {
  write(
    path.join(dir, "defaults/pref/autoconfig.js"),
    'pref("general.config.filename", "mozilla.cfg");\npref("general.config.obscure_value", 0);\npref("general.config.sandbox_enabled", false);\n',
  );
  write(path.join(dir, "mozilla.cfg"), `// first line\nlockPref("a.b", 1);\n\n${LEGACY_BLOCK}`);
};

function runInstall(home, args, code = "await install(args)") {
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    XDG_DATA_HOME: path.join(home, "data"),
    XDG_CONFIG_HOME: path.join(home, "config"),
    XDG_STATE_HOME: path.join(home, "state"),
    XDG_RUNTIME_DIR: path.join(home, "run"),
    ARGS: JSON.stringify(args),
  };
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { install, uninstall } from "./dist/install.js"; const args = JSON.parse(process.env.ARGS); ${code}`,
    ],
    { encoding: "utf8", env },
  );
}

test("install removes a stand-alone legacy loader and adds the new one, so only one bridge boots", (t) => {
  const home = tmp(t);
  const dir = browserDir(t, standaloneLoader);
  assert.equal(hasLegacyLoader(dir), true);
  const run = runInstall(home, ["--browser", dir]);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /migration: removed the old zen-mcp loader/);
  for (const gone of ["zen-mcp.cfg", "defaults/pref/zen-mcp-prefs.js"])
    assert.equal(fs.existsSync(path.join(dir, gone)), false, gone);
  const cfg = fs.readFileSync(path.join(dir, "geckobridge.cfg"), "utf8");
  assert.match(cfg, /BEGIN geckobridge/);
  assert.doesNotMatch(cfg, /zen-mcp|zenmcp/);
  assert.match(fs.readFileSync(path.join(dir, "defaults/pref/geckobridge-prefs.js"), "utf8"), /geckobridge\.cfg/);
  assert.equal(hasLegacyLoader(dir), false);
});

test("install strips only the legacy block from a shared autoconfig and keeps the user's lines", (t) => {
  const home = tmp(t);
  const dir = browserDir(t, sharedLoader);
  const run = runInstall(home, ["--browser", dir]);
  assert.equal(run.status, 0, run.stderr);
  const cfg = fs.readFileSync(path.join(dir, "mozilla.cfg"), "utf8");
  assert.match(cfg, /lockPref\("a\.b", 1\)/);
  assert.doesNotMatch(cfg, /zen-mcp|zenmcp/);
  assert.equal(cfg.match(/BEGIN geckobridge/g)?.length, 1);
  assert.equal(cfg.match(/END geckobridge/g)?.length, 1);
  const again = runInstall(home, ["--browser", dir]);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(fs.readFileSync(path.join(dir, "mozilla.cfg"), "utf8"), cfg);
});

test("a hand-written legacy block is never left next to the new loader", (t) => {
  const home = tmp(t);
  const dir = browserDir(t, (d) => {
    sharedLoader(d);
    write(path.join(d, "mozilla.cfg"), '// first line\nloadSubScript("resource://zenmcp/main.js");\n');
  });
  assert.deepEqual(legacyLoader(dir).custom, [path.join(dir, "mozilla.cfg")]);
  const run = runInstall(home, ["--browser", dir]);
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /hand-written block/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, "mozilla.cfg"), "utf8"), /geckobridge/);
});

test("uninstall removes a legacy loader too", (t) => {
  const home = tmp(t);
  const dir = browserDir(t, standaloneLoader);
  const run = runInstall(home, ["--browser", dir], "await uninstall(args)");
  assert.equal(run.status, 0, run.stderr);
  assert.equal(fs.existsSync(path.join(dir, "zen-mcp.cfg")), false);
  assert.equal(fs.existsSync(path.join(dir, "defaults/pref/zen-mcp-prefs.js")), false);
});

test("legacy macOS content actor files are removed and unrelated files are kept", (t) => {
  const home = tmp(t);
  const root = path.join(home, "Library/Application Support/zen-mcp/Extensions/child");
  const generation = path.join(
    root,
    "zen-mcp-" + "a".repeat(8) + "-" + "b".repeat(4) + "-" + "c".repeat(4) + "-" + "d".repeat(4) + "-" + "e".repeat(12),
  );
  for (const rel of [
    "actors/ZenMcpChild.sys.mjs",
    "actors/PageReader.sys.mjs",
    "actors/ElementInfo.sys.mjs",
    "actors/Overlays.sys.mjs",
    "actors/Picker.sys.mjs",
    "actors/Recorder.sys.mjs",
    "actors/WebVitals.sys.mjs",
    "actors/InputDriver.sys.mjs",
    "Agent.sys.mjs",
    "InputMotion.sys.mjs",
    "Cancellation.sys.mjs",
    "ReactInspect.sys.mjs",
    "vendor/axe.min.js",
  ])
    write(path.join(generation, rel), rel);
  write(path.join(generation, ".version"), "0.4.0\n");
  assert.equal(removeLegacyMacChildren(root), true);
  assert.equal(fs.existsSync(root), false);
  assert.equal(fs.existsSync(path.join(home, "Library/Application Support/zen-mcp")), false);

  write(path.join(generation, ".version"), "0.4.0\n");
  write(path.join(generation, "keep"), "mine");
  removeLegacyMacChildren(root);
  assert.deepEqual(fs.readdirSync(generation), ["keep"]);
});

const OLD_CLI = "'/usr/bin/node' '/home/u/.npm/node_modules/zen-browser-mcp/dist/cli.js'";

test("hooks install replaces the old Claude Code hook instead of duplicating it", (t) => {
  const file = path.join(tmp(t), "settings.json");
  const old = { type: "command", command: `${OLD_CLI} hook claude`, timeout: 5 };
  write(file, JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [old] }] } }));
  configureClaudeHook("install", file);
  const groups = JSON.parse(fs.readFileSync(file, "utf8")).hooks.UserPromptSubmit;
  assert.deepEqual(groups, [{ hooks: [{ type: "command", command: hookCommand("claude"), timeout: 5 }] }]);
});

test("Codex hooks named Zen MCP are replaced on install and removed on uninstall", (t) => {
  const dir = tmp(t);
  const file = path.join(dir, "hooks.json");
  const legacy = {
    type: "command",
    command: `${OLD_CLI} codex-hook`,
    timeout: 5,
    statusMessage: "Zen MCP: automatically connect this Codex conversation to the browser.",
  };
  const mine = { type: "command", command: "echo mine" };
  const config = () => ({
    hooks: Object.fromEntries(
      ["SessionStart", "UserPromptSubmit", "SessionEnd"].map((e) => [e, [{ hooks: [legacy, mine] }]]),
    ),
  });
  write(file, JSON.stringify(config()));
  assert.equal(legacyCodexHooksInstalled(dir), true);
  configureCodexHooks("install", dir);
  let hooks = JSON.parse(fs.readFileSync(file, "utf8")).hooks;
  for (const event of Object.keys(hooks)) {
    const all = hooks[event].flatMap((g) => g.hooks);
    assert(all.includes(all.find((h) => h.command === "echo mine")));
    assert.equal(all.filter((h) => h.statusMessage?.startsWith("GeckoBridge:")).length, 1);
    assert.equal(
      all.some((h) => h.statusMessage?.startsWith("Zen MCP")),
      false,
    );
  }
  assert.equal(legacyCodexHooksInstalled(dir), false);

  write(file, JSON.stringify(config()));
  configureCodexHooks("uninstall", dir);
  hooks = JSON.parse(fs.readFileSync(file, "utf8")).hooks;
  for (const event of Object.keys(hooks)) assert.deepEqual(hooks[event], [{ hooks: [mine] }]);
});

test("the old Antigravity hook key is replaced, but a key the user wrote is kept", (t) => {
  const dir = tmp(t);
  const file = path.join(dir, "hooks.json");
  write(
    file,
    JSON.stringify({ "zen-browser": { PreInvocation: [{ type: "command", command: `${OLD_CLI} hook antigravity` }] } }),
  );
  configureAntigravityHook("install", file);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, "utf8"))), ["geckobridge"]);
  configureAntigravityHook("uninstall", file);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), {});

  const theirs = { "zen-browser": { PreInvocation: [{ type: "command", command: "my-own-script" }] } };
  write(file, JSON.stringify(theirs));
  configureAntigravityHook("install", file);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, "utf8"))).sort(), ["geckobridge", "zen-browser"]);
  configureAntigravityHook("uninstall", file);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), theirs);
});

test("the old OpenCode plugin file is removed by install and uninstall, a foreign zen-browser.js is not", (t) => {
  const file = path.join(tmp(t), "plugins", "geckobridge.js");
  const legacy = path.join(path.dirname(file), "zen-browser.js");
  write(
    legacy,
    "// zen-browser-mcp plugin: delivers what you send from the browser.\nexport const ZenBrowser = () => ({});\n",
  );
  assert.equal(legacyOpenCodePluginInstalled(file), true);
  configureOpenCodePlugin("install", file);
  assert.equal(fs.existsSync(legacy), false);
  assert.equal(openCodePluginInstalled(file), true);

  write(legacy, "// zen-browser-mcp plugin: old\n");
  configureOpenCodePlugin("uninstall", file);
  assert.equal(fs.existsSync(legacy), false);
  assert.equal(fs.existsSync(file), false);

  write(legacy, "export const Mine = async () => ({});\n");
  configureOpenCodePlugin("install", file);
  assert.equal(fs.existsSync(legacy), true);
});

test("hooks install tells the user what it migrated", (t) => {
  const home = tmp(t);
  fs.mkdirSync(path.join(home, ".codex"));
  write(path.join(home, ".config/opencode/plugins/zen-browser.js"), "// zen-browser-mcp plugin: old\n");
  write(
    path.join(home, ".codex/hooks.json"),
    JSON.stringify({
      hooks: {
        SessionStart: [
          {
            hooks: [
              {
                type: "command",
                command: `${OLD_CLI} codex-hook`,
                statusMessage: "Zen MCP: automatically connect this Codex conversation to the browser.",
              },
            ],
          },
        ],
      },
    }),
  );
  const out = hooksCommand("install", home, {});
  assert.match(out, /migration: replaced the old OpenCode plugin/);
  assert.match(out, /migration: replaced the old Codex hooks/);
});

const hash = (text) => createHash("sha256").update(text).digest("hex");

function legacySkill(home, { edited = false, stamped = true } = {}) {
  const dir = path.join(home, ".claude/skills/zen-browser");
  write(path.join(dir, "SKILL.md"), edited ? "edited by the user" : "old skill");
  if (stamped) write(path.join(dir, ".installed"), `${hash("old skill")} 0.4.0\n`);
  return dir;
}

test("skill install removes the old zen-browser skill only when it is ours and unmodified", (t) => {
  const home = tmp(t);
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  const targets = skillTargets(home, {});
  const dir = legacySkill(home);
  const out = [];
  const log = console.log;
  console.log = (line) => out.push(line);
  try {
    skillCommand("install", targets);
  } finally {
    console.log = log;
  }
  assert.equal(fs.existsSync(dir), false);
  assert(out.some((line) => /migration: removed the old zen-browser skill/.test(line)));
  assert.equal(skillStatus(targets)[0].status, "current");

  for (const options of [{ edited: true }, { stamped: false }]) {
    const kept = legacySkill(home, options);
    quiet(() => skillCommand("install", targets));
    assert(fs.existsSync(path.join(kept, "SKILL.md")), JSON.stringify(options));
    fs.rmSync(kept, { recursive: true });
  }

  const withNotes = legacySkill(home);
  write(path.join(withNotes, "notes.md"), "mine");
  quiet(() => skillCommand("install", targets));
  assert.deepEqual(fs.readdirSync(withNotes), ["notes.md"]);
});

test("the server refreshes skills and drops the old copy only once the new skill is in place", (t) => {
  const home = tmp(t);
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  const targets = skillTargets(home, {});
  const dir = legacySkill(home);
  refreshSkills(targets);
  assert.equal(fs.existsSync(dir), true, "no new skill yet");
  quiet(() => skillCommand("install", targets));
  legacySkill(home);
  refreshSkills(targets);
  assert.equal(fs.existsSync(dir), false);
  assert.deepEqual(removeLegacySkills(targets), []);
});

test("doctor findings name each leftover and the command that resolves it", (t) => {
  const home = tmp(t);
  const dir = browserDir(t, standaloneLoader);
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.mkdirSync(path.join(home, ".codex"));
  legacySkill(home);
  write(path.join(home, ".config/opencode/plugins/zen-browser.js"), "// zen-browser-mcp plugin: old\n");
  write(
    path.join(home, ".claude", ".claude.json"),
    JSON.stringify({ mcpServers: { zen: { type: "stdio", command: "zen-browser-mcp", args: [] } } }),
  );
  const data = path.join(home, "data", "zen-mcp");
  fs.mkdirSync(data, { recursive: true });
  const findings = legacyFindings({
    browsers: [{ name: "Custom", dir }],
    home,
    env: { CLAUDE_CONFIG_DIR: path.join(home, ".claude"), CODEX_HOME: path.join(home, ".codex") },
    dirs: { config: path.join(home, "none", "config"), state: path.join(home, "none", "state"), data },
    clientArgs: ["claude", "--dangerously-load-development-channels", "server:zen"],
  });
  const text = findings.map((f) => `${f.text} → ${f.fix}`).join("\n");
  assert.match(text, /Custom still has the old zen-mcp loader.*→ geckobridge install/);
  assert.match(text, /old zen-browser skill is still in .*→ geckobridge skill install/);
  assert.match(text, /OpenCode: the old zen-browser plugin.*→ geckobridge hooks install/);
  assert.match(text, /Claude Code: zen still starts the old zen-browser-mcp command/);
  assert.match(text, /server:zen.*→ claude --dangerously-load-development-channels server:geckobridge/);
  assert.deepEqual(
    findings.filter((f) => f.problem).map((f) => f.fix),
    ["geckobridge install"],
  );
  assert.match(text, /zen-mcp \(old browser files\) is left from zen-browser-mcp/);
  const clean = tmp(t);
  assert.deepEqual(
    legacyFindings({
      browsers: [],
      home: clean,
      env: {},
      dirs: { config: clean + "/a", state: clean + "/b", data: clean + "/c" },
      clientArgs: [],
    }),
    [],
  );
});

test("the old server:zen channel flag is flagged, and only server:geckobridge enables channels", () => {
  const flag = (name) => ["claude", "--dangerously-load-development-channels", `server:${name}`];
  assert.equal(legacyChannelArgs(flag("zen")), true);
  assert.equal(legacyChannelArgs(flag("zen-mcp")), true);
  assert.equal(legacyChannelArgs(flag("geckobridge")), false);
  assert.equal(legacyChannelArgs([...flag("zen"), "server:geckobridge"]), false);
  assert.equal(channelArgs(flag("geckobridge")), true);
  assert.equal(channelArgs(flag("zen")), false);
});
