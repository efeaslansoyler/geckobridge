// why: This opt-in check sends a real pick to the exact Codex conversation supplied in the environment.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { contactRelay, ensureCodexRelay } from "../src/codex-relay.ts";
import { THREAD_ID } from "../src/delivery.ts";
import { chrome, resultText } from "./support/bridge.ts";

const threadId = process.env.CODEX_THREAD_ID;
assert(
  threadId && THREAD_ID.test(threadId),
  "Run in the intended Codex command environment; CODEX_THREAD_ID must be present.",
);
const label = `Zen delivery test ${randomUUID().slice(0, 8)}`;
const client = new Client({ name: "codex-mcp-client", version: "delivery-smoke" });
const transport = new StdioClientTransport({ command: process.execPath, args: ["src/server.ts"], cwd: process.cwd() });
async function tool(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  assert(!result.isError, resultText(result));
  return result;
}
const receiverExisted = await contactRelay(threadId);
const automatic = process.argv.includes("--automatic");
if (automatic) assert(receiverExisted, "The hook must have started this conversation receiver already.");
let tabId: number | undefined;
try {
  await client.connect(transport);
  if (!automatic) await tool("connect_session", { threadId, label });
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    target = await chrome(
      `[...h.subscribers.values()].filter(s => ${automatic ? `s.threadId === ${JSON.stringify(threadId)}` : `s.name.includes(${JSON.stringify(label)})`}).map(s => ({id:s.id,name:s.name}))[0] ?? null`,
    );
    if (!target) await sleep(100);
  }
  assert(target, "Codex subscription did not register");
  tabId = JSON.parse(resultText(await tool("tabs_create_mcp"))).tabId;
  await tool("navigate", {
    tabId,
    url:
      "data:text/html;charset=utf-8," +
      encodeURIComponent(
        '<!doctype html><title>Zen selection delivery test</title><button style="font:24px system-ui;margin:60px;padding:20px">Queue test element</button>',
      ),
  });
  const tree = resultText(await tool("read_page", { tabId }));
  const ref = tree.match(/button "Queue test element" \[([^\]]+)\]/)?.[1];
  assert(ref, tree);
  await chrome(
    `(() => {const browser=h.findTab(${tabId}).linkedBrowser;h.startPick(browser.ownerDocument.defaultView,{browser});return true;})()`,
  );
  await tool("computer", { tabId, action: "left_click", ref });
  let ready = false;
  for (let i = 0; i < 40; i++) {
    ready = await chrome('Boolean(h.pick?.liveItems.length && h.island.pickMode === "compose")');
    if (ready) break;
    await sleep(100);
  }
  assert(ready, "The browser element picker did not reach compose mode");
  const note =
    "ZEN_PICK_QUEUE_TEST_20261020_B: a real Zen element pick sent through the Codex queue for a test the user approved. When it reaches you, only confirm that it arrived with its element context; don't send further messages or change files.";
  await chrome(`(async () => {await h.sendPick(${JSON.stringify(note)},${JSON.stringify(target.id)});return true;})()`);
  const result = await chrome(
    `(() => {const i=h.findTab(${tabId}).linkedBrowser.ownerDocument.getElementById('geckobridge-island');return {mode:h.island.pickMode,text:i.textContent,agent:i.getAttribute('data-geckobridge-agent')};})()`,
  );
  assert.equal(result.mode, "sent");
  assert.equal(result.agent, "codex");
  assert(result.text.includes("Queued for") || result.text.includes("kuyruğa alındı"), result.text);
  console.log(
    "✓ Actual MCP binding → browser picker → element context/screenshot → codex queue → acknowledged mint island",
  );
  console.log("Queued to thread:", threadId);
} finally {
  if (tabId) await tool("tabs_close_mcp", { tabId }).catch(() => {});
  await client.close();
  if (!automatic) {
    if (receiverExisted) await ensureCodexRelay({ threadId, cwd: process.cwd() });
    else await contactRelay(threadId, "stop");
  }
}
