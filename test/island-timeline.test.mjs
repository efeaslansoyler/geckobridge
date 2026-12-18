import test from "node:test";
import assert from "node:assert/strict";
import * as agentModule from "../browser/Agent.sys.mjs";
import { importESModule } from "./support/modules.mjs";

class Element {
  children = [];
  value = "";
  attrs = new Map();
  style = { setProperty: (k, v) => this.attrs.set(k, v) };
  classList = { toggle() {} };
  listeners = new Map();
  append(...nodes) {
    this.children.push(...nodes);
  }
  setAttribute(k, v) {
    this.attrs.set(k, v);
  }
  removeAttribute(k) {
    this.attrs.delete(k);
  }
  toggleAttribute(k, on) {
    if (on) this.attrs.set(k, "");
    else this.attrs.delete(k);
  }
  addEventListener(event, cb) {
    this.listeners.set(event, cb);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  focus() {}
  contains() {
    return false;
  }
  removeEventListener() {}
  remove() {}
  querySelector(selector) {
    for (const child of this.children) {
      if (typeof child !== "object") continue;
      if (child.className?.split(" ").includes(selector.slice(1))) return child;
      const match = child.querySelector(selector);
      if (match) return match;
    }
    return null;
  }
}

test("island mini timeline records up to 6 live steps newest-first, formats durations/errors, and opens history", async () => {
  const originalServices = globalThis.Services;
  const originalChromeUtils = globalThis.ChromeUtils;
  globalThis.Services = { locale: { appLocaleAsBCP47: "en" }, io: { newURI: (x) => x } };
  globalThis.ChromeUtils = { importESModule };
  try {
    const { Island } = await import("../browser/Island.sys.mjs");
    const documentElement = new Element();
    const win = {
      document: { documentElement, createElementNS: () => new Element() },
      windowUtils: { loadSheet() {}, removeSheet() {}, AUTHOR_SHEET: 1 },
      gBrowser: { tabContainer: new Element() },
      addEventListener() {},
      removeEventListener() {},
    };
    const browser = { ownerDocument: { defaultView: win }, currentURI: { host: "example.test" } };
    const openedHistory = [];
    const info = { version: "0.4.0", onDisk: "0.4.0", pending: false };
    const island = new Island(
      {
        openHistory: (w) => openedHistory.push(w),
        bridgeStatus: () => info,
        reloadBridge: () => {
          info.pending = true;
        },
      },
      { setTimeout: () => 1, clearTimeout() {} },
    );
    island.attach(win);
    const el = documentElement.children[0];
    const timeline = el.querySelector(".timeline");
    const list = el.querySelector(".tl-list");

    const claude = agentModule.identifyAgent("claude-code");
    island.working(browser, "example.test — reading", { session: "s1", agent: claude });
    assert(!timeline.attrs.has("has-steps"));

    el.listeners.get("mouseenter")();
    const status = el.querySelector(".bridge-version");
    const reload = el.querySelector(".bridge-reload");
    assert.equal(status.textContent, "Bridge 0.4.0 · In sync");
    assert(reload.hidden);
    info.onDisk = "0.5.0-nightly.123";
    el.listeners.get("mouseenter")();
    assert(!reload.hidden);
    reload.listeners.get("click")({ stopPropagation() {} });
    assert.match(status.textContent, /Update pending/);
    assert(reload.hidden);
    el.listeners.get("mouseleave")();
    for (let i = 1; i <= 7; i++) {
      const s = island.recordStepStart(browser, {
        session: "s1",
        agent: claude,
        tool: "computer",
        label: `step ${i}`,
        detail: `target-${i}`,
      });
      if (i === 6) {
        island.recordStepEnd(s, { status: "error", durationMs: 1460, error: "Element not found" });
      } else if (i < 7) {
        island.updateStep(s, { detail: `refined-${i}` });
        island.recordStepEnd(s, { status: "ok", durationMs: i * 100 });
      }
    }

    // why: Recent steps stay collapsed by default until the user clicks the toggle.
    assert(timeline.attrs.has("has-steps"));
    assert(!timeline.attrs.has("open"));
    assert(!el.attrs.has("timeline-open"));
    assert.equal(list.children.length, 0);
    assert.equal(el.querySelector(".tl-toggle").textContent, "▸ Recent steps (6)");
    island.setLayout("sidebar");
    assert.equal(list.children.length, 6);
    island.setLayout("island");
    assert.equal(list.children.length, 0);

    el.querySelector(".tl-toggle").listeners.get("click")({ stopPropagation() {} });
    assert(timeline.attrs.has("open"));
    assert(el.attrs.has("timeline-open"));
    assert.equal(el.querySelector(".tl-toggle").textContent, "▾ Recent steps (6)");
    assert.equal(island.stepsOf(browser).length, 6);
    assert.equal(list.children.length, 6);

    const rows = list.children;
    assert.equal(rows[0].attrs.get("status"), "running");
    assert.equal(rows[0].querySelector(".tl-label").textContent, "step 7");
    assert.equal(rows[0].querySelector(".tl-dur").textContent, "…");

    assert.equal(rows[1].attrs.get("status"), "error");
    assert.equal(rows[1].querySelector(".tl-detail").textContent, "Element not found");
    assert(rows[1].querySelector(".tl-detail").attrs.has("error"));
    assert.equal(rows[1].querySelector(".tl-dur").textContent, "1.5s");

    assert.equal(rows[2].attrs.get("status"), "ok");
    assert.equal(rows[2].querySelector(".tl-detail").textContent, "refined-5");
    assert.equal(rows[2].querySelector(".tl-dur").textContent, "500ms");

    // why: History button delegates to the openHistory action.
    el.querySelector(".tl-history").listeners.get("click")({ stopPropagation() {} });
    assert.deepEqual(openedHistory, [win]);

    // why: Clicking toggle again folds the list back up; releasing clears recorded steps.
    el.querySelector(".tl-toggle").listeners.get("click")({ stopPropagation() {} });
    assert(!timeline.attrs.has("open"));
    assert.equal(list.children.length, 0);

    island.setLayout("sidebar");
    assert(!timeline.attrs.has("open"));
    island.release(browser);
    assert.equal(island.stepsOf(browser).length, 0);
    assert(!timeline.attrs.has("has-steps"));
    island.destroy();
  } finally {
    globalThis.Services = originalServices;
    globalThis.ChromeUtils = originalChromeUtils;
  }
});
