import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import {
  BrowserResolver,
  canonicalPath,
  deliveryScope,
  discoverInstances,
  parseBrowserFlags,
} from "../dist/instances.js";
import { IS_WINDOWS, formatTcpEndpoint } from "../dist/paths.js";
import { config } from "../browser/Config.sys.mjs";
import * as policy from "../browser/Policy.sys.mjs";
import { normalizeConfig, renderConfig } from "../browser/SiteRules.sys.mjs";

function fixture(t, { discoverable = false } = {}) {
  const runtime = fs.mkdtempSync(path.join(os.tmpdir(), "zi-"));
  const dir = discoverable ? path.join(runtime, "geckobridge") : runtime;
  if (discoverable) fs.mkdirSync(dir, { mode: 0o700 });
  const legacy = path.join(dir, "legacy.sock");
  const servers = new Set();
  t.after(async () => {
    await Promise.all([...servers].map((server) => new Promise((resolve) => server.close(resolve))));
    fs.rmSync(runtime, { recursive: true, force: true });
  });
  async function listen(socket, onClient = (client) => client.end()) {
    const server = net.createServer(onClient);
    if (IS_WINDOWS) {
      await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
      if (socket) fs.writeFileSync(socket, JSON.stringify({ port: server.address().port }));
    } else {
      await new Promise((resolve, reject) => server.once("error", reject).listen(socket, resolve));
    }
    servers.add(server);
    const close = async () => {
      await new Promise((resolve) => server.close(resolve));
      servers.delete(server);
    };
    close.port = IS_WINDOWS ? server.address().port : undefined;
    return close;
  }
  async function instance(index, fields = {}, onClient) {
    const id = String(index).padStart(16, "0");
    const metadata = path.join(dir, id + ".json");
    const token = IS_WINDOWS ? String(index).padStart(32, "a") : undefined;
    const close = await listen(IS_WINDOWS ? null : path.join(dir, id + ".sock"), onClient);
    const socket = IS_WINDOWS ? formatTcpEndpoint(close.port, token) : path.join(dir, id + ".sock");
    const data = {
      browser: "Zen",
      installationDir: canonicalPath("/opt/zen"),
      profileDir: canonicalPath(`/profiles/profile-${index}`),
      profileName: `Profile ${index}`,
      pid: process.pid,
      bridgeVersion: "dev",
      bridgeGeneration: 1,
      startedAt: index,
      focusedAt: index * 10,
      ...fields,
      ...(IS_WINDOWS ? { port: close.port, token } : {}),
    };
    const write = (changes = {}) =>
      fs.writeFileSync(metadata, JSON.stringify({ ...data, ...changes }), { mode: 0o600 });
    write();
    return { socket, metadata, close, write, data };
  }
  const resolver = (options = {}) =>
    new BrowserResolver({ dir, legacy, override: "", env: {}, config: () => ({}), ...options });
  return { dir, runtime, legacy, listen, resolver, instance };
}

test("discovery returns live metadata and removes dead and refused entries", async (t) => {
  const { dir, instance } = fixture(t);
  const live = await instance(1);
  const dead = await instance(2, { pid: 2147483647 });
  const refused = await instance(3);
  if (IS_WINDOWS) {
    await refused.close();
  } else {
    fs.renameSync(refused.socket, refused.socket + ".moved");
    await refused.close();
    fs.renameSync(refused.socket + ".moved", refused.socket);
  }
  assert.deepEqual(await discoverInstances(dir), [{ ...live.data, socket: live.socket }]);
  for (const entry of [dead, refused]) {
    if (!IS_WINDOWS) assert(!fs.existsSync(entry.socket));
    assert(!fs.existsSync(entry.metadata));
  }
});

test("selection prefers CLI flags, then env, then config, then focus", async (t) => {
  const { resolver, instance } = fixture(t);
  const zen = await instance(1);
  const ff = await instance(2, { browser: "Firefox", installationDir: "/opt/firefox" });
  const config = () => ({ browser: "zen", profile: "Profile 1" });
  const env = { GECKOBRIDGE_BROWSER: "Firefox", GECKOBRIDGE_PROFILE: "Profile 2" };
  const cli = resolver({ config, env });
  cli.flags = parseBrowserFlags(["--browser", "/opt/zen", "--profile", "Profile 1"]);
  assert.equal((await cli.resolve()).socket, zen.socket);
  assert.equal((await resolver({ config, env }).resolve()).socket, ff.socket);
  assert.equal((await resolver({ config }).resolve()).socket, zen.socket);
  assert.equal((await resolver().resolve()).socket, ff.socket);
  assert.equal((await resolver({ env: { GECKOBRIDGE_PROFILE: "Profile 1" } }).resolve()).socket, zen.socket);
  await assert.rejects(
    resolver({ config: () => ({ browser: "Zen", profile: "Missing" }) }).resolve(),
    /browser "Zen", profile "Missing".*not running/,
  );
  await ff.close();
  assert.equal((await resolver().resolve()).reason, "only running instance");
});

test("selection is sticky across focus, config edits, and a bridge reload, then reports failover", async (t) => {
  const { resolver, instance } = fixture(t);
  const first = await instance(1);
  const second = await instance(2);
  let config = { profile: "Profile 1" };
  const sticky = resolver({ config: () => config });
  const [a, b] = await Promise.all([sticky.resolve(), sticky.resolve()]);
  assert.equal(a, b, "concurrent callers must select the same instance");
  assert.equal(a.socket, first.socket);
  config = {};
  second.write({ focusedAt: 500 });
  assert.equal((await sticky.resolve()).socket, first.socket);
  await first.close();
  const reloaded = await instance(3, { ...first.data, bridgeGeneration: 2 });
  const afterReload = await sticky.resolve();
  assert.equal(afterReload.socket, reloaded.socket);
  assert.equal(sticky.browserChange(afterReload), undefined);

  await reloaded.close();
  const changed = await sticky.resolve();
  assert.equal(changed.socket, second.socket);
  assert.match(sticky.browserChange(changed), /changed from Zen \/ Profile 1 to Zen \/ Profile 2/);
  assert.equal(sticky.browserChange(changed), undefined);
});

test("a detached receiver stays scoped to the calling client's installation and profile", async (t) => {
  const { resolver, instance } = fixture(t);
  const first = await instance(1);
  const second = await instance(2);
  const source = await resolver({ config: () => ({ profile: "Profile 1" }) }).resolve();
  const receiver = resolver({ config: () => ({ profile: "Profile 2" }) });
  receiver.pinDelivery(source);
  assert.notEqual(deliveryScope(source), deliveryScope(await resolver().resolve()));
  assert.equal((await receiver.resolve()).socket, first.socket);
  await first.close();
  await assert.rejects(receiver.resolve(), /Profile 1.*not running/);
  const restarted = await instance(3, { ...first.data, startedAt: 3 });
  assert.equal((await receiver.resolve()).socket, restarted.socket);
  assert.equal(deliveryScope(await receiver.resolve()), deliveryScope(source));
  assert.equal((await resolver().resolve()).socket, second.socket);
});

test("exact socket override skips discovery and config; legacy is used with no discoverable instance", async (t) => {
  const { dir, legacy, listen, resolver } = fixture(t);
  const override = path.join(dir, "custom.sock");
  const direct = resolver({
    dir: "/not-a-directory",
    override,
    config: () => assert.fail("override must not read config"),
  });
  assert.deepEqual(await direct.list(), []);
  assert.deepEqual(await direct.resolve(), { socket: override, reason: "GECKOBRIDGE_SOCKET" });

  await listen(legacy);
  assert.deepEqual(await resolver().resolve(), { socket: legacy, reason: "legacy socket fallback" });
  await assert.rejects(resolver({ config: () => ({ browser: "Zen" }) }).resolve(), /browser "Zen".*not running/);
});

test("a prompt hook can drain the exact client inbox in a browser that stayed selected", async (t) => {
  const { instance, runtime } = fixture(t, { discoverable: true });
  const clientSession = "sticky-session-id";
  function inbox(reply) {
    return (socket) => {
      socket.once("data", (data) => {
        const request = JSON.parse(data.toString());
        assert.equal(request.tool, "inbox_take");
        assert.equal(request.args.clientSession, clientSession);
        socket.end(JSON.stringify({ ok: true, content: [{ type: "text", text: reply }] }) + "\n");
      });
    };
  }
  await instance(1, {}, inbox("Pick in the original browser"));
  await instance(2, {}, inbox(""));
  const run = promisify(execFile);
  const env = {
    ...process.env,
    XDG_RUNTIME_DIR: runtime,
    XDG_CONFIG_HOME: runtime,
    GECKOBRIDGE_SOCKET: "",
    GECKOBRIDGE_BROWSER: "",
    GECKOBRIDGE_PROFILE: "",
  };
  const call = run(process.execPath, ["dist/cli.js", "hook", "claude"], { env });
  call.child.stdin.end(JSON.stringify({ session_id: clientSession }));
  const { stdout } = await call;
  assert.match(stdout, /Pick in the original browser/);
});

test("browser selection survives CLI config writes and a browser-side permission toggle", (t) => {
  const { dir } = fixture(t);
  const file = path.join(dir, "geckobridge", "config.jsonc");
  const cli = (...args) =>
    execFileSync(process.execPath, ["dist/cli.js", "config", ...args], {
      env: { ...process.env, XDG_CONFIG_HOME: dir },
      encoding: "utf8",
    });
  cli("browser", " /opt/zen ", "--profile", " Profile 1 ");
  cli("browser-mode", "agent");
  const bridge = config({
    normalizeConfig,
    renderConfig,
    policy,
    configPath: file,
    permissionsPath: path.join(dir, "permissions.jsonc"),
    localFile: (file) => ({ path: file, exists: () => fs.existsSync(file), lastModifiedTime: 1 }),
    readTextFile: ({ path }) => fs.readFileSync(path, "utf8"),
    writeTextFile: ({ path }, value) => fs.writeFileSync(path, value),
  });
  bridge.toggleMode();
  assert.match(cli(), /browser: \/opt\/zen \/ Profile 1/);
  assert.deepEqual(normalizeConfig(policy.parseConfig(fs.readFileSync(file, "utf8"))), {
    ...normalizeConfig({ mode: "ask" }),
    browser: "/opt/zen",
    profile: "Profile 1",
    browserMode: "agent",
  });
  cli("browser", "clear");
  assert.match(cli(), /browser: \(automatic\)/);
});

test("browser mode precedence and profile isolation apply before focus", async (t) => {
  const { agentProfile, profileOwner, TEMPORARY_DIR } = await import("../dist/profiles.js");
  const { resolver, instance, listen, legacy } = fixture(t);
  const user = await instance(1);
  const firefoxDir = canonicalPath("/opt/firefox");
  const zenDir = canonicalPath("/opt/zen");
  const firefox = await instance(2, {
    browser: "Firefox",
    installationDir: firefoxDir,
    browserMode: "autonomous-agent",
    profileDir: agentProfile(firefoxDir),
  });
  const agent = await instance(3, {
    browserMode: "agent",
    launchedByMcp: false,
    profileDir: agentProfile(zenDir),
  });
  const scratch = await instance(4, {
    browserMode: "scratch",
    launchedByMcp: true,
    profileOwner,
    profileDir: path.join(TEMPORARY_DIR, "owned"),
  });
  const autonomous = await instance(5, {
    browserMode: "autonomous",
    launchedByMcp: true,
    profileOwner,
    profileDir: path.join(TEMPORARY_DIR, "headless"),
  });
  await instance(6, {
    browserMode: "scratch",
    launchedByMcp: true,
    profileOwner: "another MCP process",
    profileDir: path.join(TEMPORARY_DIR, "other"),
  });
  await instance(7, { profileDir: agentProfile(zenDir) });
  await instance(8, { browserMode: "scratch", profileOwner });
  assert.equal((await resolver().resolve()).socket, user.socket);
  const config = () => ({ browser: "Zen", profile: "Missing", browserMode: "autonomous-agent" });
  assert.equal((await resolver({ config }).resolve()).socket, agent.socket);
  const env = { GECKOBRIDGE_BROWSER_MODE: "autonomous", GECKOBRIDGE_PROFILE: "Also missing" };
  assert.equal((await resolver({ config, env }).resolve()).socket, autonomous.socket);
  const cli = resolver({ config, env });
  cli.flags = parseBrowserFlags(["--browser-mode", "scratch"]);
  assert.equal((await cli.resolve()).socket, scratch.socket);
  const firefoxClient = resolver({ config });
  firefoxClient.flags = parseBrowserFlags(["--browser-mode", "agent", "--browser", "Firefox"]);
  assert.equal((await firefoxClient.resolve()).socket, firefox.socket);
  assert.throws(() => parseBrowserFlags(["--browser-mode", "unsupported"]), /browserMode must be/);

  await scratch.close();
  await listen(legacy);
  await assert.rejects(resolver({ env: { GECKOBRIDGE_BROWSER_MODE: "scratch" } }).resolve(), /scratch.*not running/);
});

test("private runtime directories are tightened when ours and refused when foreign", async () => {
  const { privateDir } = await import("../dist/paths.js");
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "zen-private-"));
  try {
    const loose = path.join(base, "loose");
    fs.mkdirSync(loose, { mode: 0o755 });
    if (!IS_WINDOWS) fs.chmodSync(loose, 0o755);
    privateDir(loose);
    if (!IS_WINDOWS) assert.equal(fs.statSync(loose).mode & 0o777, 0o700);
    const file = path.join(base, "file");
    fs.writeFileSync(file, "");
    assert.throws(() => privateDir(file));
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("the installer keeps writes and removals inside the browser folder", async () => {
  const { assertInside } = await import("../dist/install.js");
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "zen-install-"));
  try {
    const root = path.join(base, "browser");
    const outside = path.join(base, "outside");
    fs.mkdirSync(path.join(root, "defaults"), { recursive: true });
    fs.mkdirSync(outside);
    assertInside(root, path.join(root, "defaults", "pref", "geckobridge-prefs.js"));
    const link = path.join(base, "link");
    const dirType = IS_WINDOWS ? "junction" : "dir";
    fs.symlinkSync(root, link, dirType);
    assert.equal(
      assertInside(link, path.join(link, "geckobridge.cfg")),
      path.join(fs.realpathSync(root), "geckobridge.cfg"),
    );
    fs.symlinkSync(outside, path.join(root, "defaults", "pref"), dirType);
    assert.throws(() => assertInside(root, path.join(root, "defaults", "pref", "geckobridge-prefs.js")), /outside/);
    try {
      fs.symlinkSync(path.join(outside, "x.cfg"), path.join(root, "geckobridge.cfg"));
      assert.throws(() => assertInside(root, path.join(root, "geckobridge.cfg")), /outside/);
    } catch (error) {
      if (!IS_WINDOWS || error.code !== "EPERM") throw error;
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("sudo writes need a path that only root can change", async () => {
  if (IS_WINDOWS) return;
  const { assertRootChain } = await import("../dist/install.js");
  assertRootChain("/usr/geckobridge-test/geckobridge.cfg");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zen-chain-"));
  try {
    if (process.getuid?.() !== 0) assert.throws(() => assertRootChain(path.join(dir, "geckobridge.cfg")), /non-root/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("loopback TCP endpoints validate loopback host, redact tokens, and send the auth token on the wire", async () => {
  const { displayEndpoint, parseEndpoint } = await import("../dist/paths.js");
  const { call } = await import("../dist/zen.js");
  const token = "0123456789abcdef0123456789abcdef";
  assert.deepEqual(parseEndpoint(`tcp://127.0.0.1:43210#${token}`), {
    kind: "tcp",
    host: "127.0.0.1",
    port: 43210,
    token,
  });
  assert.equal(displayEndpoint(`tcp://127.0.0.1:43210#${token}`), "tcp://127.0.0.1:43210");
  assert.throws(() => parseEndpoint("tcp://192.168.1.5:43210#" + token), /Invalid loopback bridge endpoint/);
  assert.throws(() => parseEndpoint("tcp://127.0.0.1:99999#" + token), /Invalid loopback bridge endpoint/);

  let received;
  const server = net.createServer((peer) => {
    peer.once("data", (bytes) => {
      received = JSON.parse(bytes.toString());
      peer.end(JSON.stringify({ ok: true, content: [{ type: "text", text: "pong" }] }) + "\n");
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const endpoint = formatTcpEndpoint(server.address().port, token);
    const reply = await call("ping", {}, 2000, undefined, undefined, { socket: endpoint, reason: "test" });
    assert.deepEqual(reply, [{ type: "text", text: "pong" }]);
    assert.equal(received.token, token);
    assert.equal(received.tool, "ping");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
