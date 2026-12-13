import assert from "node:assert/strict";
import test from "node:test";
import { readTools } from "../browser/ReadTools.sys.mjs";
import { bridgeContext, Stopped } from "./support/bridge.mjs";

function fixture(t, failure) {
  t.mock.timers.enable({ apis: ["Date"] });
  const top = { id: 1 };
  const frames = [top, ...[2, 3, 4].map((id) => ({ id, top, currentWindowGlobal: {} }))];
  const browser = {
    browsingContext: top,
    ownerDocument: { defaultView: { BrowsingContext: { get: (id) => frames[id - 1] } } },
  };
  const budgets = [];
  const ctx = bridgeContext({
    browserFor: () => browser,
    frameOf: () => top,
    framesOf: () => frames,
    readContext: () => ({}),
    readOutput: (_browser, _scope, _context, out) => out,
    text: String,
    query: async (_browser, name, _data, timeout = 30000, frame = top) => {
      budgets.push(timeout);
      if (failure && frame !== top) throw failure;
      const time = frame.id === 1 ? 1000 : frame.id === 2 ? 2000 : 30000;
      t.mock.timers.tick(Math.min(time, timeout));
      if (time > timeout) throw new Error("Slow frame");
      if (name === "text") return { title: "Page", url: "https://test/", text: "Useful" };
      if (name === "find") return { value: [{ line: "Useful", score: 1 }] };
      return { value: frame === top ? "Page\nurl\n\nUseful\n{{frame:2}}\n{{frame:4}}" : "Child\n{{frame:3}}" };
    },
  });
  return { tools: readTools(ctx), budgets };
}

for (const tool of ["get_page_text", "read_page", "find"]) {
  test(`${tool} shares one deadline across frames and reports partial results`, async (t) => {
    const { tools, budgets } = fixture(t);
    const result = await tools[tool]({ tabId: 1, query: "Useful" });
    assert.deepEqual(budgets, [30000, 29000, 27000]);
    assert.match(result, /Useful/);
    assert.match(result, /incomplete|could not read/i);
  });

  test(`${tool} propagates Stop in a child frame`, async (t) => {
    const { tools } = fixture(t, new Stopped());
    await assert.rejects(tools[tool]({ tabId: 1, query: "Useful" }), Stopped);
  });
}
