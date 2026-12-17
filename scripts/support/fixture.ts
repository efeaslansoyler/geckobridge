// why: Fixture setup is not an agent operation; route it only to test-owned pages without opening permission cards.
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { chrome, chromeText } from "./bridge.ts";

export function fixtureTransportEnv() {
  const keys = [
    "XDG_RUNTIME_DIR",
    "XDG_CONFIG_HOME",
    "XDG_DATA_HOME",
    "XDG_STATE_HOME",
    "GECKOBRIDGE_SOCKET",
    "GECKOBRIDGE_BROWSER",
    "GECKOBRIDGE_PROFILE",
  ];
  const env = Object.fromEntries(keys.flatMap((key) => (process.env[key] ? [[key, process.env[key]!]] : [])));
  return { ...env, GECKOBRIDGE_CHANNEL: "0" };
}

export async function pageEval(tabId: number, code: string): Promise<string> {
  return chromeText(`(async () => {
    const browser = h.findTab(${tabId})?.linkedBrowser;
    if (!browser) throw new Error("Tab ${tabId} is closed.");
    return (await h.backgroundQuery(browser, "eval", { code: ${JSON.stringify(code)} }, browser.browsingContext)).value;
  })()`);
}

export const clipboardPrompt = ["System clipboard permission", "Sistem panosu izni"];

// why: Consent checks must see each prompt, even when a missing prompt would let the tool succeed.
export async function answerPrompt(tabId: number, match: string | string[], action: "allow" | "deny" | "wait") {
  const labels = Array.isArray(match) ? match : [match];
  const button = action === "allow" ? ".ok" : ".cancel";
  for (let i = 0; i < 100; i++) {
    const ready = await chrome(`(() => {
      const island = h.findTab(${tabId}).ownerDocument.getElementById("geckobridge-island");
      if (!island || island.hidden || island.getAttribute("state") !== "ask") return false;
      if (!${JSON.stringify(labels)}.some(label => island.textContent.includes(label))) return false;
      if (${action !== "wait"}) island.querySelector("${button}").click();
      return true;
    })()`);
    if (ready) return;
    await sleep(50);
  }
  throw new Error(`Expected island prompt matching ${match} did not appear.`);
}

// why: Answer only a prompt matching the fixture's own operation.
export async function approveWhile<T>(running: Promise<T>, match: string): Promise<T> {
  let done = false;
  const settled = running.finally(() => {
    done = true;
  });
  const answering = (async () => {
    while (!done) {
      await chrome(`(() => {
        for (const win of Services.wm.getEnumerator("navigator:browser")) {
          const island = win.document.getElementById("geckobridge-island");
          if (!island || island.hidden || island.getAttribute("state") !== "ask") continue;
          if (!island.querySelector(".message").textContent.includes(${JSON.stringify(match)})) continue;
          island.querySelector(".ok").click();
          return true;
        }
        return false;
      })()`).catch(() => {});
      await sleep(100);
    }
  })();
  try {
    return await settled;
  } finally {
    await answering;
  }
}

export async function httpFixtures() {
  const pages = new Map<string, string>();
  const server = http.createServer((req, res) => {
    const html = pages.get(req.url ?? "");
    res.writeHead(html ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  server.unref();
  return (html: string) => {
    const route = "/" + pages.size;
    pages.set(route, html);
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}${route}`;
  };
}
