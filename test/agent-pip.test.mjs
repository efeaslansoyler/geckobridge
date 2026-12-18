import test from "node:test";
import assert from "node:assert/strict";
import * as agentModule from "../browser/Agent.sys.mjs";
import { bridgeContext } from "./support/bridge.mjs";
import { importESModule } from "./support/modules.mjs";

class Element {
  children = [];
  attrs = new Map();
  style = { setProperty: (k, v) => this.attrs.set(k, v) };
  classList = { toggle() {} };
  listeners = new Map();
  hidden = false;
  textContent = "";
  value = "";
  width = 0;
  height = 0;
  drawn = 0;
  append(...nodes) {
    for (const n of nodes) {
      if (typeof n === "object") n.parentNode = this;
      this.children.push(n);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  focus() {}
  contains() {
    return false;
  }
  getAttribute(k) {
    return this.attrs.get(k);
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
  addEventListener(event, callback) {
    const list = this.listeners.get(event) ?? [];
    list.push(callback);
    this.listeners.set(event, list);
  }
  removeEventListener(event, callback) {
    const list = this.listeners.get(event);
    if (!list) return;
    const i = list.indexOf(callback);
    if (i >= 0) list.splice(i, 1);
  }
  emit(event, payload = {}) {
    for (const fn of [...(this.listeners.get(event) ?? [])]) fn(payload);
  }
  closest(tag) {
    return this.tagName === tag ? this : null;
  }
  getContext() {
    return {
      drawImage: () => {
        this.drawn++;
      },
    };
  }
  get offsetWidth() {
    return this.getBoundingClientRect().width;
  }
  get offsetHeight() {
    return this.getBoundingClientRect().height;
  }
  getBoundingClientRect() {
    const w = parseFloat(this.style.width) || 360;
    const h = parseFloat(this.children[0]?.style?.height) || 225;
    const left = parseFloat(this.style.left) || 800;
    const top = parseFloat(this.style.top) || 500;
    return { left, top, right: left + w, bottom: top + h, width: w, height: h };
  }
  remove() {
    this.removed = true;
  }
  querySelector(selector) {
    const cls = selector.slice(1);
    for (const child of this.children) {
      if (typeof child !== "object") continue;
      if (child.className?.split(" ").includes(cls)) return child;
      const match = child.querySelector(selector);
      if (match) return match;
    }
    return null;
  }
}

function makeWindow(selectedBrowser) {
  const documentElement = new Element();
  const tabContainer = new Element();
  const listeners = new Map();
  const win = {
    devicePixelRatio: 1,
    document: {
      documentElement,
      getElementById: (id) => documentElement.children.find((el) => el.id === id),
      createElementNS(_ns, tag) {
        const el = new Element();
        el.tagName = tag;
        return el;
      },
    },
    windowUtils: { loadSheet() {}, removeSheet() {}, AUTHOR_SHEET: 1 },
    gBrowser: {
      selectedBrowser,
      tabContainer,
      tabpanels: {
        getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 800, width: 1280, height: 800 }),
      },
    },
    addEventListener(event, fn) {
      const list = listeners.get(event) ?? [];
      list.push(fn);
      listeners.set(event, list);
    },
    removeEventListener(event, fn) {
      const list = listeners.get(event);
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit(event, payload = {}) {
      for (const fn of [...(listeners.get(event) ?? [])]) fn(payload);
    },
  };
  return { win, documentElement, tabContainer };
}

function makeBrowser(win, host, snaps = { count: 0 }) {
  return {
    isConnected: true,
    ownerDocument: { defaultView: win },
    currentURI: { host },
    getBoundingClientRect: () => ({ width: 1200, height: 750 }),
    browsingContext: {
      currentWindowGlobal: {
        async drawSnapshot() {
          snaps.count++;
          return { width: 360, height: 225, close() {} };
        },
      },
    },
  };
}

test("agent pop-out hides on its own tab, renders on other tabs, supports drag/resize, and respects takeover/release", async () => {
  const originalServices = globalThis.Services;
  const originalChromeUtils = globalThis.ChromeUtils;
  globalThis.Services = { locale: { appLocaleAsBCP47: "en" }, io: { newURI: (x) => x } };
  globalThis.ChromeUtils = { importESModule };
  try {
    const { AgentPip } = await import("../browser/AgentPip.sys.mjs");
    const userTab = { isConnected: true };
    const { win, documentElement, tabContainer } = makeWindow(userTab);
    const snapsA = { count: 0 };
    const snapsB = { count: 0 };
    const tabA = makeBrowser(win, "alpha.test", snapsA);
    const tabB = makeBrowser(win, "beta.test", snapsB);
    const agentTabs = new Set([tabA, tabB]);
    const taken = new Set();
    let stopped = false;
    const calls = [];
    const timers = [];
    const geometry = {};

    const pip = new AgentPip(
      {
        goTo: (b) => calls.push(["goTo", b]),
        takeOver: (b) => calls.push(["takeOver", b]),
        stop: () => {
          stopped = true;
          calls.push(["stop"]);
          pip.refresh();
        },
        resume: () => {
          stopped = false;
          calls.push(["resume"]);
          pip.refresh();
        },
        stopped: () => stopped,
        takeover: (b) => (agentTabs.has(b) ? { taken: taken.has(b) } : null),
        isAgentTab: (b) => agentTabs.has(b),
        agentBrowsers: () =>
          [...agentTabs].map((browser, i) => ({
            browser,
            agent: agentModule.identifyAgent(i === 0 ? "claude" : "codex"),
            host: browser.currentURI.host,
            action: i === 0 ? "clicking" : "reading",
            active: i === 0,
          })),
      },
      {
        setTimeout: (fn) => {
          timers.push(fn);
          return timers.length;
        },
        clearTimeout() {},
      },
      geometry,
    );

    pip.attach(win);
    const el = documentElement.children[0];
    assert.equal(el.hidden, true);

    assert.equal(pip.open(tabA), true);
    assert.equal(pip.watching(tabA), true);
    assert.equal(el.hidden, false);
    assert.equal(el.querySelector(".host").textContent, "alpha.test");
    assert.equal(el.querySelector(".count").textContent, "1/2");

    // why: Flush the scheduled capture callback to verify canvas rendering.
    await timers.pop()();
    assert.equal(snapsA.count, 1);
    assert.equal(el.querySelector(".stage").children[0].drawn, 1);

    // why: Switching onto the mirrored tab hides the floating copy so it does not duplicate the page.
    win.gBrowser.selectedBrowser = tabA;
    tabContainer.emit("TabSelect");
    assert.equal(el.hidden, true);
    await timers.pop()();
    assert.equal(snapsA.count, 1);

    win.gBrowser.selectedBrowser = userTab;
    tabContainer.emit("TabSelect");
    assert.equal(el.hidden, false);

    // why: Dragging repositions inside bounds and resizing adjusts width while clamping.
    const stage = el.querySelector(".stage");
    const resize = el.querySelector(".resize");
    const beforeLeft = parseFloat(el.style.left);
    stage.emit("mousedown", { button: 0, clientX: 900, clientY: 600, target: stage, preventDefault() {} });
    win.emit("mousemove", { clientX: 700, clientY: 420 });
    win.emit("mouseup");
    assert.equal(parseFloat(el.style.left), beforeLeft - 200);

    const startLeft = parseFloat(el.style.left);
    stage.emit("mousedown", { button: 0, clientX: 900, clientY: 600, target: resize, preventDefault() {} });
    win.emit("mousemove", { clientX: 1020, clientY: 600 });
    win.emit("mouseup");
    assert.equal(geometry.width, 480);
    assert.equal(parseFloat(el.style.left), startLeft);

    // why: Multi-tab navigation switches cleanly to the second agent tab and double-click jumps to it.
    el.querySelector(".next").emit("click", { stopPropagation() {} });
    assert.equal(pip.watching(tabB), true);
    assert.equal(el.querySelector(".host").textContent, "beta.test");
    stage.emit("dblclick", { target: stage });
    assert.deepEqual(calls.pop(), ["goTo", tabB]);

    // why: Stop pauses capture and toggles the button to Resume.
    el.querySelector(".stop").emit("click", { stopPropagation() {} });
    assert.equal(el.attrs.has("paused"), true);
    assert.equal(el.querySelector(".stop").textContent, "Resume");
    await timers.pop()();
    assert.equal(snapsB.count, 0);
    el.querySelector(".stop").emit("click", { stopPropagation() {} });
    assert.equal(el.attrs.has("paused"), false);

    // why: Taking over the pinned tab immediately closes the pop-out so user activity is never mirrored.
    taken.add(tabB);
    pip.refresh();
    assert.equal(pip.isOpen, false);
    assert.equal(el.hidden, true);
    taken.delete(tabB);

    // why: Auto-follow mode falls back to another watchable agent tab when the current one is released.
    assert.equal(pip.open(null, { follow: true }), true);
    assert.equal(pip.watching(tabA), true);
    agentTabs.delete(tabA);
    pip.release(tabA);
    assert.equal(pip.watching(tabB), true);
    agentTabs.delete(tabB);
    pip.release(tabB);
    assert.equal(pip.isOpen, false);

    pip.destroy();
    assert.equal(el.removed, true);
  } finally {
    globalThis.Services = originalServices;
    globalThis.ChromeUtils = originalChromeUtils;
  }
});

test("island hover preview pop-out button opens the pop-out for the previewed browser", async () => {
  const originalServices = globalThis.Services;
  const originalChromeUtils = globalThis.ChromeUtils;
  globalThis.Services = { locale: { appLocaleAsBCP47: "en" }, io: { newURI: (x) => x } };
  globalThis.ChromeUtils = { importESModule };
  try {
    const { Island } = await import("../browser/Island.sys.mjs");
    const { win, documentElement } = makeWindow({ isConnected: true });
    const browser = makeBrowser(win, "example.test");
    const popped = [];
    const island = new Island(
      {
        popOut: (target) => popped.push(target),
      },
      { setTimeout: () => 1, clearTimeout() {} },
    );
    island.attach(win);
    island.working(browser, "example.test — reading");
    const el = documentElement.children[0];
    const btn = el.querySelector(".popout");
    assert.ok(btn);
    let stopped = false;
    btn.emit("click", {
      stopPropagation() {
        stopped = true;
      },
    });
    assert.equal(stopped, true);
    assert.deepEqual(popped, [browser]);
    assert.equal(island.activityOf(browser).active, true);
  } finally {
    globalThis.Services = originalServices;
    globalThis.ChromeUtils = originalChromeUtils;
  }
});

test("live layout changes keep the island, drafts and saved pop-out geometry across windows", async (t) => {
  const { Services, ChromeUtils } = globalThis;
  globalThis.Services = { io: { newURI: (x) => x } };
  globalThis.ChromeUtils = { importESModule };
  t.after(() => Object.assign(globalThis, { Services, ChromeUtils }));
  const { Island } = await import("../browser/Island.sys.mjs");
  const { AgentPip } = await import("../browser/AgentPip.sys.mjs");
  const { win, documentElement } = makeWindow({});
  const browser = makeBrowser(win, "layout.test");
  const saved = { width: 360, right: 40, bottom: 30 };
  const geometry = { ...saved };
  const timers = { setTimeout: () => 1, clearTimeout() {} };
  const pip = new AgentPip({ agentBrowsers: () => [{ browser, agent: { id: "codex" } }] }, timers, geometry);
  let source = "{}";
  const ctx = bridgeContext({
    configPath: "config.jsonc",
    localFile: (path) => ({ path, exists: () => true, lastModifiedTime: 1, fileSize: source.length }),
    readTextFile: () => source,
  });
  ctx.readConfig();
  const island = new Island({ onRender: () => pip.refresh() }, timers);
  ctx.island = island;
  island.setLayout(ctx.currentConfig().ui.layout);
  let resize;
  const observed = new Set();
  win.ResizeObserver = class {
    constructor(callback) {
      resize = callback;
    }
    observe(node) {
      observed.add(node);
    }
    disconnect() {
      observed.clear();
    }
  };
  island.attach(win);
  pip.attach(win);
  const [el, popup] = documentElement.children;
  el.offsetTop = 600;
  el.offsetLeft = 800;
  assert(observed.has(el));
  assert.equal(el.getAttribute("data-geckobridge-layout"), "island");
  island.recording(browser, "Record", "First step");
  pip.open(browser);
  const initial = popup.getBoundingClientRect();
  const change = (layout) => {
    source = JSON.stringify({ ui: { layout } });
    ctx.readConfig();
    assert.equal(documentElement.children[0], el);
    assert.equal(el.getAttribute("data-geckobridge-layout"), layout);
    assert.deepEqual(geometry, saved);
  };
  change("corner");
  assert.equal(el.getAttribute("state"), "recording");
  assert.equal(popup.getBoundingClientRect().bottom, 590);
  el.offsetTop = 470;
  resize([{ target: el }]);
  assert.equal(popup.getBoundingClientRect().bottom, 460);
  el.offsetTop = 160;
  resize([{ target: el }]);
  assert.equal(popup.getBoundingClientRect().right, 788);
  assert.deepEqual(geometry, saved);
  const second = makeWindow({});
  island.attach(second.win);
  const other = second.documentElement.children[0];
  assert.equal(other.attrs.get("data-geckobridge-layout"), "corner");
  island.askEnded();
  assert(el.hidden);
  assert.deepEqual(popup.getBoundingClientRect(), initial);
  const id = island.ask(browser, "permission", "Continue?", true);
  const note = el.querySelector(".answer-note");
  note.value = "Keep this draft";
  el.listeners.get("mouseenter")[0]();
  change("sidebar");
  assert.equal(other.attrs.get("data-geckobridge-layout"), "sidebar");
  assert.equal(popup.getBoundingClientRect().right, 788);
  assert.equal(popup.getBoundingClientRect().bottom, initial.bottom);
  assert(el.attrs.has("previewing"));
  assert.equal(el.querySelector(".answer-note"), note);
  assert.equal(note.value, "Keep this draft");
  const stage = popup.querySelector(".stage");
  stage.emit("mousedown", { button: 0, target: stage, clientX: 600, clientY: 600, preventDefault() {} });
  win.emit("mousemove", { clientX: 620, clientY: 580 });
  assert.equal(popup.getBoundingClientRect().right, 788);
  assert.deepEqual(geometry, { ...saved, bottom: saved.bottom + 20 });
  win.emit("mousemove", { clientX: 600, clientY: 600 });
  win.emit("mouseup");
  assert.deepEqual(geometry, saved);
  el.offsetLeft = 300;
  pip.refresh();
  assert.equal(popup.getBoundingClientRect().left, 14);
  assert.equal(popup.getBoundingClientRect().right, 288);
  const handle = popup.querySelector(".resize");
  assert.equal(popup.getBoundingClientRect().width, 274);
  stage.emit("mousedown", { button: 0, target: handle, clientX: 288, clientY: 770, preventDefault() {} });
  win.emit("mousemove", { clientX: 268, clientY: 770 });
  assert.equal(popup.getBoundingClientRect().width, 254);
  assert.equal(geometry.width, 254);
  win.emit("mousemove", { clientX: 288, clientY: 770 });
  win.emit("mouseup");
  assert.deepEqual(geometry, saved);
  const panels = win.gBrowser.tabpanels;
  const bounds = panels.getBoundingClientRect;
  panels.getBoundingClientRect = () => ({ ...bounds(), width: 490, right: 490 });
  el.offsetLeft = 102;
  pip.refresh();
  assert.equal(popup.getBoundingClientRect().width, 76);
  stage.emit("mousedown", { button: 0, target: handle, clientX: 90, clientY: 770, preventDefault() {} });
  win.emit("mousemove", { clientX: 90, clientY: 771 });
  win.emit("mouseup");
  assert.deepEqual(geometry, saved);
  stage.emit("mousedown", { button: 0, target: handle, clientX: 90, clientY: 770, preventDefault() {} });
  win.emit("mousemove", { clientX: 80, clientY: 770 });
  assert.equal(geometry.width, 240);
  win.emit("mousemove", { clientX: 90, clientY: 770 });
  win.emit("mouseup");
  assert.deepEqual(geometry, saved);
  change("island");
  assert.equal(popup.getBoundingClientRect().width, 360);
  panels.getBoundingClientRect = bounds;
  pip.refresh();
  assert.deepEqual(popup.getBoundingClientRect(), initial);
  island.askEnded(id);
  win.emit("unload");
  assert.equal(observed.size, 0);
  island.destroy();
  pip.destroy();
});
