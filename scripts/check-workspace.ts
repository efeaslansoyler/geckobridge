// why: Restore the prior workspace setting and remove only the fixture space.
import assert from "node:assert/strict";
import { CONFIG_FILE as configFile } from "../src/paths.ts";
import { readConfig } from "../src/config-file.ts";
import fs from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { chromeText, resultText } from "./support/bridge.ts";
import "./support/require-sandbox.ts";

const SPACE = `geckobridge-check-${Date.now().toString(36)}`;
const original = fs.existsSync(configFile) ? fs.readFileSync(configFile, "utf8") : null;
let client: Client | undefined;
let tabId: number | undefined;
async function tool(name: string, args: Record<string, unknown> = {}) {
  const result = await client!.callTool({ name, arguments: args }, undefined, { timeout: 60_000 });
  assert(!result.isError, resultText(result));
  return resultText(result);
}
const spaces = `Services.wm.getMostRecentWindow("navigator:browser").gZenWorkspaces`;

try {
  assert(readConfig().mode !== "ask", "Requires your existing auto mode; no settings changed.");
  // why: A just-started window has no initialized workspaces, so its active space is not known yet.
  await chromeText(
    `(async () => { const w = Services.wm.getMostRecentWindow("navigator:browser"); await w.delayedStartupPromise; await w.gZenWorkspaces?.promiseInitialized; return "ok"; })()`,
  );
  assert.equal(
    await chromeText(`!!${spaces}?.workspaceEnabled`),
    "true",
    "Zen workspaces are not available in this browser.",
  );
  const before = await chromeText(`${spaces}.activeWorkspace`);
  fs.writeFileSync(configFile, JSON.stringify({ ...readConfig(), workspace: SPACE }, null, 2) + "\n");

  const env = Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
  client = new Client({ name: "claude-code", version: "workspace-test" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["src/server.ts"],
      cwd: process.cwd(),
      env: { ...env, GECKOBRIDGE_CHANNEL: "0" },
    }),
  );
  tabId = JSON.parse(await tool("tabs_create_mcp")).tabId;
  const placed = JSON.parse(
    await chromeText(
      `(() => { const z = ${spaces}; const s = z.getWorkspaces().find(w => w.name === ${JSON.stringify(SPACE)}); const t = z.allStoredTabs.find(t => t.linkedBrowser?.browserId === ${tabId}); return JSON.stringify({ space: s?.uuid, tab: t?.getAttribute("zen-workspace-id"), active: z.activeWorkspace }); })()`,
    ),
  );
  assert(placed.space, "workspace was not created");
  assert.equal(placed.tab, placed.space);
  assert.equal(placed.active, before);
  console.log("ok  new agent tab opened in the configured space; your space stayed active");

  await tool("navigate", { tabId, url: "https://example.com/" });
  const ref = /\b(ref_\w+)\b/.exec(await tool("find", { tabId, query: "Learn more" }))![1];
  await tool("computer", { tabId, action: "left_click", ref });
  await tool("wait_for", { tabId, text: "Example Domains", timeout: 20 });
  const shot = await client.callTool({ name: "computer", arguments: { tabId, action: "screenshot", scale: 0.3 } });
  assert((shot.content as any[]).some((c) => c.type === "image"));
  assert.equal(await chromeText(`${spaces}.activeWorkspace`), before);
  console.log("ok  navigate, find, click and screenshot work in the hidden space");

  const listed = JSON.parse(await tool("tabs_context_mcp"));
  assert(
    listed.tabs.some((t: any) => t.tabId === tabId),
    "tab missing from tabs_context_mcp",
  );
  console.log("ok  the tab stays listed while its space is hidden");
} finally {
  if (tabId != null) await tool("tabs_close_mcp", { tabId }).catch(() => {});
  await client?.close().catch(() => {});
  if (original === null) fs.rmSync(configFile, { force: true });
  else fs.writeFileSync(configFile, original);
  await chromeText(
    `(async () => { const z = ${spaces}; const s = z.getWorkspaces().find(w => w.name === ${JSON.stringify(SPACE)}); if (s) await z.removeWorkspace(s.uuid); return "ok"; })()`,
  ).catch(() => {});
  console.log("Setting restored, test space removed.");
}
