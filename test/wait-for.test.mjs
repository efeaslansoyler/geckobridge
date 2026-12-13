import assert from "node:assert/strict";
import test from "node:test";
import { Stopped } from "../browser/Control.sys.mjs";
import { DialogOpen, PageGone } from "../browser/PageQuery.sys.mjs";
import { readTools } from "../browser/ReadTools.sys.mjs";

function wait(polls, options = {}) {
  let poll = 0;
  const tools = readTools({
    DialogOpen,
    Stopped,
    browserFor: () => ({}),
    framesOf: () => polls[poll],
    query: async (_browser, _name, _args, _timeout, frame) => {
      if (frame instanceof Error) throw frame;
      return { value: frame };
    },
    operationSleep: async () => {
      if (++poll >= polls.length) throw new Error("Unexpected retry");
    },
    text: () => poll,
  });
  return tools.wait_for({ tabId: 1, text: "Loading", gone: true, ...options });
}

test("disappearance requires a complete poll even across navigation", async () => {
  assert.equal(await wait([[], [new PageGone()], [false, new PageGone()], [false, true], [false, false]]), 4);
});

test("a failed check cannot confirm disappearance at timeout", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const tools = readTools({
    DialogOpen,
    Stopped,
    browserFor: () => ({}),
    framesOf: () => [1],
    query: async () => {
      throw new Error("No document");
    },
    operationSleep: async (ms) => t.mock.timers.tick(ms),
  });
  await assert.rejects(tools.wait_for({ tabId: 1, text: "Loading", gone: true, timeout: 0.3 }), /Not met/);
  assert.equal(Date.now(), 300);
});

test("a positive match is conclusive even if another frame failed", async () => {
  assert.equal(await wait([[new PageGone(), true]], { gone: false }), 0);
});

test("Stop and page dialogs interrupt a wait immediately", async () => {
  for (const error of [new Stopped(), new DialogOpen()]) await assert.rejects(wait([[error]]), error);
});

test("wait_for shares the requested timeout across frame queries", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const budgets = [];
  const tools = readTools({
    DialogOpen,
    Stopped,
    browserFor: () => ({}),
    framesOf: () => [1, 2, 3],
    query: async (_browser, _name, _args, timeout) => {
      budgets.push(timeout);
      t.mock.timers.tick(Math.min(400, timeout));
      return { value: false };
    },
    operationSleep: async (ms) => t.mock.timers.tick(ms),
  });
  await assert.rejects(tools.wait_for({ tabId: 1, text: "Loading", timeout: 1 }), /Not met/);
  assert.deepEqual(budgets, [1000, 600, 200]);
  assert.equal(Date.now(), 1000);
});
