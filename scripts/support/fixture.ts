// why: Fixture setup is not an agent operation; route it only to test-owned pages without opening permission cards.
import http from "node:http";
import type { AddressInfo } from "node:net";
import { call } from "../../src/zen.ts";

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
  const result = await call("chrome_eval", {
    code: `(async () => {
      const browser = h.findTab(${tabId})?.linkedBrowser;
      if (!browser) throw new Error("Tab ${tabId} is closed.");
      return (await h.backgroundQuery(browser, "eval", { code: ${JSON.stringify(code)} }, browser.browsingContext)).value;
    })()`,
  });
  return result
    .filter((c) => c.type === "text")
    .map((c) => (c as { text: string }).text)
    .join("\n");
}

// why: Answer only a prompt matching the fixture's own operation.
export async function approveWhile<T>(running: Promise<T>, match: string): Promise<T> {
  let done = false;
  const settled = running.finally(() => {
    done = true;
  });
  const answering = (async () => {
    while (!done) {
      await call("chrome_eval", {
        code: `(() => {
          for (const win of Services.wm.getEnumerator("navigator:browser")) {
            const island = win.document.getElementById("geckobridge-island");
            if (!island || island.hidden || island.getAttribute("state") !== "ask") continue;
            if (!island.querySelector(".message").textContent.includes(${JSON.stringify(match)})) continue;
            island.querySelector(".ok").click();
            return true;
          }
          return false;
        })()`,
      }).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 100));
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
