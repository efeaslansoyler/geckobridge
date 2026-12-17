import assert from "node:assert/strict";
import { call } from "../src/zen.ts";
import { httpFixtures } from "./support/fixture.ts";
import "./support/require-sandbox.ts";

const baseline = process.argv.includes("--baseline");
assert.equal(process.platform, "darwin");
assert.equal(process.env.MOZ_DISABLE_CONTENT_SANDBOX, undefined);
const command = async (name: string, args: object) => {
  const result = await call(name, args);
  const text = result.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");
  if (result.isError) throw new Error(text);
  return text;
};
const info = JSON.parse(
  await command("chrome_eval", {
    code: `(() => {
    const {classes: Cc, interfaces: Ci} = Components;
    const res = Services.io.getProtocolHandler("resource").QueryInterface(Ci.nsIResProtocolHandler);
    if (${baseline}) {
      res.setSubstitution("geckobridge-child", res.getSubstitution("geckobridge"));
      // why: Force a fresh module URL even if another tab already loaded the working actor.
      ChromeUtils.unregisterWindowActor("GeckoBridge");
      ChromeUtils.registerWindowActor("GeckoBridge", {
        parent: { esModuleURI: "resource://geckobridge/actors/GeckoBridgeParent.sys.mjs?baseline" },
        child: { esModuleURI: "resource://geckobridge-child/actors/GeckoBridgeChild.sys.mjs?baseline" },
        safeForUntrustedWebProcess: true,
        allFrames: true,
      });
    }
    return {
      browser: Services.appinfo.name, version: Services.appinfo.version,
      disabled: Services.env.exists("MOZ_DISABLE_CONTENT_SANDBOX"),
      effectiveContentSandboxLevel: Cc["@mozilla.org/sandbox/sandbox-settings;1"].getService(Ci.mozISandboxSettings).effectiveContentSandboxLevel,
      child: res.getSubstitution("geckobridge-child").spec,
      bridge: res.getSubstitution("geckobridge").spec,
    };
  })()`,
  }),
);
console.log(info);
assert.equal(info.disabled, false);
assert(info.effectiveContentSandboxLevel >= 3);
if (baseline) assert.equal(info.child, info.bridge);
else
  assert.match(decodeURI(info.child), /\/Library\/Application Support\/geckobridge\/Extensions\/child\/geckobridge-/);
const serve = await httpFixtures();
const url = serve(
  `<!doctype html><title>Actor probe</title><button onclick="this.textContent='Clicked'">Probe</button>`,
);
const { tabId } = JSON.parse(await command("tabs_create_mcp", { url }));
try {
  const read = () => command("get_page_text", { tabId });
  if (baseline) {
    await assert.rejects(read, (error) => {
      console.log("Baseline #102:", String(error));
      return /page did not respond within 30 s/i.test(String(error));
    });
  } else {
    assert.match(await read(), /Probe/);
    const found = await command("find", { tabId, query: "Probe" });
    const ref = found.match(/button "Probe" \[(ref_\w+)\]/)?.[1];
    assert(ref, found);
    await command("computer", { tabId, action: "left_click", ref });
    assert.match(await read(), /Clicked/);
    console.log("✓ HTTP get_page_text, find, click", url);
  }
} finally {
  await command("tabs_close_mcp", { tabId });
}
