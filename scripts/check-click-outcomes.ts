import assert from "node:assert/strict";
import { call, type Content } from "../src/zen.ts";
import "./support/require-sandbox.ts";

const agent = { id: "codex", name: "Codex" };
const text = (content: Content[]) =>
  content
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("\n");
const command = async (tool: string, args: object = {}) => text(await call(tool, args, 60000, agent));
const refOf = (tree: string, name: string) => {
  const ref = tree
    .split("\n")
    .find((line) => line.includes(`button "${name}"`))
    ?.match(/\[(ref_\w+)\]/)?.[1];
  assert(ref, `Missing ${name} in ${tree}`);
  return ref;
};

const page = `<!doctype html><title>Offers</title>
<button onclick="void 0">Details</button>
<button onclick="setTimeout(() => offers.prepend(offers.lastElementChild), 500)">Sort by price</button>
<ol id="offers"><li>Oak 90</li><li>Ash 40</li></ol>
<button onclick="day.replaceWith(day.cloneNode(true))">Refresh dates</button>
<button id="day" onclick="this.textContent='Selected'">Friday</button>`;
const { tabId } = JSON.parse(await command("tabs_create_mcp"));
const click = (ref: string) => ({ name: "computer", input: { tabId, action: "left_click", ref } });
try {
  const tree = await command("navigate", {
    tabId,
    url: "data:text/html;charset=utf-8," + encodeURIComponent(page),
    read: "interactive",
  });
  const sort = click(refOf(tree, "Sort by price"));
  const missing = await call(
    "browser_batch",
    {
      actions: [
        click(refOf(tree, "Details")),
        { name: "wait_for", input: { tabId, selector: "dialog", timeout: 0.5 } },
        sort,
      ],
    },
    60000,
    agent,
  );
  assert(missing.isError);
  assert.match(text(missing), /left_click done: button "Details"/);
  assert.match(text(missing), /Not met.*remaining 1 step/);
  console.log("✓ A hit without a detail view fails verification and stops the batch");

  const rows = () => command("get_page_text", { tabId });
  assert.match(await rows(), /Oak 90[\s\S]*Ash 40/);
  const sorted = await call(
    "browser_batch",
    {
      actions: [
        sort,
        { name: "wait_for", input: { tabId, selector: "li:first-child", text: "Ash 40", timeout: 3 } },
        { name: "get_page_text", input: { tabId } },
      ],
    },
    60000,
    agent,
  );
  assert(!sorted.isError, text(sorted));
  assert.match(text(sorted), /Ash 40[\s\S]*Oak 90/);
  console.log("✓ A delayed sort is confirmed by the first row before reading the new order");

  const old = refOf(tree, "Friday");
  await command("computer", click(refOf(tree, "Refresh dates")).input);
  await assert.rejects(command("computer", click(old).input), /not found/);
  const fresh = refOf(await command("find", { tabId, query: "Friday" }), "Friday");
  assert.notEqual(fresh, old);
  await command("computer", click(fresh).input);
  assert.match(await rows(), /Selected/);
  console.log("✓ find recovers a replaced date control and the page confirms the selection");
} finally {
  await command("tabs_close_mcp", { tabId });
}
