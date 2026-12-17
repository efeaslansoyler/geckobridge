import test from "node:test";
import assert from "node:assert/strict";
import { syncBrowserFiles, updateNotice } from "../dist/install.js";
import { VERSION } from "../dist/paths.js";
import { bridgeUpdate } from "../browser/BridgeUpdate.sys.mjs";

test("sync asks for idle activation without forcing legacy bridges to reload", async () => {
  for (const installed of ["0.0.1", VERSION, "999.0.0-nightly.1", "dev", null]) {
    const calls = [];
    await syncBrowserFiles({
      installed,
      copy: () => calls.push("copy"),
      request: async (tool, args) => {
        calls.push([tool, args]);
        throw new Error("browser closed");
      },
    });
    const ping = ["ping", { sync: VERSION }];
    assert.deepEqual(calls, installed === "0.0.1" ? ["copy", ping] : installed === VERSION ? [ping] : []);
  }
});

test("only legacy mismatches require a restart, failed activation reports recovery", () => {
  const info = { version: "0.3.0", onDisk: "0.4.0" };
  assert.match(updateNotice(info), /restart the browser once/);
  assert.match(updateNotice({ ...info, safeReload: true, updatePending: true }), /Update pending/);
  assert.match(updateNotice({ ...info, startError: "failure" }), /previous bridge/);
  assert.equal(updateNotice({ version: VERSION, onDisk: VERSION }), undefined);
  assert.match(updateNotice({ version: "99.0.0", onDisk: "99.0.0" }), /intentional downgrade/);
});

function fixture() {
  const timers = new Set();
  const ctx = {
    calls: new Set(),
    tabRequests: new Map(),
    heldInputFrames: new Map(),
    picks: {},
    demonstrations: { running: new Set() },
    recordings: {},
    video: {},
    watches: { list: new Map() },
    har: { roots: new Map() },
    networkControl: {},
    browserSettings: { entries: new Map() },
    extensionPanels: { entries: new Map() },
    setTimeout(fn, ms) {
      assert.equal(ms, 5000);
      timers.add(fn);
      return fn;
    },
    clearTimeout(fn) {
      timers.delete(fn);
    },
  };
  let reloads = 0;
  const update = bridgeUpdate(ctx, () => reloads++);
  function tick() {
    for (const fn of [...timers]) {
      timers.delete(fn);
      fn();
    }
    return reloads;
  }
  return { ctx, update, tick, timers };
}

test("an update waits for queued work and a full idle period after the last reply", async () => {
  const { ctx, update, tick, timers } = fixture();
  const gate = Promise.withResolvers();
  ctx.handle = () => gate.promise;
  const request = update.handle();
  update.schedule();
  update.schedule();
  assert.equal(timers.size, 1);
  assert.equal(tick(), 0);
  const [previous] = timers;
  gate.resolve();
  await request;
  assert(!timers.has(previous));
  assert.equal(tick(), 1);
  assert.equal(tick(), 1);
  assert.equal(update.pending, false);
});

test("long-lived activity delays updates, and shutdown cancels the timer", () => {
  const { ctx, update, tick } = fixture();
  update.schedule();
  for (const [object, key] of [
    [ctx.picks, "current"],
    [ctx.video, "busy"],
    [ctx.networkControl, "busy"],
    [ctx.recordings, "busy"],
  ]) {
    object[key] = true;
    assert.equal(tick(), 0);
    object[key] = false;
  }
  for (const map of [
    ctx.watches.list,
    ctx.har.roots,
    ctx.tabRequests,
    ctx.heldInputFrames,
    ctx.browserSettings.entries,
    ctx.extensionPanels.entries,
  ]) {
    map.set(1, true);
    assert.equal(tick(), 0);
    map.clear();
  }
  update.cancel();
  assert.equal(tick(), 0);
});
