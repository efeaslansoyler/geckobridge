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

test("a failed check cannot confirm disappearance at timeout", async () => {
  await assert.rejects(wait([[new Error("No document")]], { timeout: 0 }), /Not met/);
});

test("a positive match is conclusive even if another frame failed", async () => {
  assert.equal(await wait([[new PageGone(), true]], { gone: false }), 0);
});

test("Stop and page dialogs interrupt a wait immediately", async () => {
  for (const error of [new Stopped(), new DialogOpen()]) await assert.rejects(wait([[error]]), error);
});
