import test from "node:test";
import assert from "node:assert/strict";
import { loadActor } from "./support/actor.mjs";
import { importESModule } from "./support/modules.mjs";
import * as themes from "../browser/Agent.sys.mjs";
import { Picks } from "../browser/Picks.sys.mjs";

function treeHarness() {
  class Node {
    children = [];
    attrs = new Map();
    isConnected = true;
    nodeType = 1;
    classList = [];
    style = { setProperty() {} };
    offsetWidth = 80;
    rect = { left: 20, top: 40, width: 100, height: 30 };
    constructor(name = "div", id = "") {
      this.localName = name;
      this.tagName = name.toUpperCase();
      this.id = id;
      this.textContent = this.innerText = id;
      this.outerHTML = `<${name} id="${id}">${id}</${name}>`;
    }
    append(...nodes) {
      for (const child of nodes) {
        child.parentElement = this;
        this.children.push(child);
      }
    }
    attachShadow() {
      return (this.shadow = new Node());
    }
    setAttribute(k, v) {
      this.attrs.set(k, v);
    }
    getAttribute(k) {
      return this.attrs.get(k) || "";
    }
    hasAttribute(k) {
      return this.attrs.has(k);
    }
    getBoundingClientRect() {
      return this.rect;
    }
    remove() {
      this.isConnected = false;
      if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((n) => n !== this);
    }
  }

  const root = new Node("html");
  const body = new Node("body");
  root.append(body);
  const card = new Node("section", "card");
  card.rect = { left: 10, top: 10, width: 400, height: 200 };
  const title = new Node("h2", "title");
  title.rect = { left: 20, top: 20, width: 200, height: 30 };
  const btn = new Node("button", "save");
  btn.rect = { left: 20, top: 70, width: 120, height: 36 };
  const icon = new Node("span", "icon");
  icon.rect = { left: 24, top: 74, width: 16, height: 16 };
  const cancel = new Node("button", "cancel");
  cancel.rect = { left: 160, top: 70, width: 100, height: 36 };
  btn.append(icon);
  card.append(title, btn, cancel);
  body.append(card);

  const all = [card, title, btn, icon, cancel];
  const document = {
    URL: "https://fixture.test/app",
    title: "App",
    documentElement: root,
    body,
    createElement: (name) => new Node(name),
    querySelectorAll: (sel) => all.filter((n) => sel === `#${n.id}`),
    elementFromPoint: () => hit,
    elementsFromPoint: (x, y) =>
      all.filter(
        (n) =>
          x >= n.rect.left && x <= n.rect.left + n.rect.width && y >= n.rect.top && y <= n.rect.top + n.rect.height,
      ),
  };
  for (const n of [root, body, ...all]) n.ownerDocument = document;
  let hit = icon;
  const listeners = new Map();
  const window = {
    innerWidth: 800,
    innerHeight: 600,
    scrollX: 0,
    scrollY: 0,
    devicePixelRatio: 1,
    CSS: { escape: (v) => v },
    getComputedStyle: () => ({
      display: "block",
      position: "static",
      fontWeight: "400",
      fontSize: "14px",
      lineHeight: "20px",
      fontFamily: "sans-serif",
      backgroundColor: "rgba(0, 0, 0, 0)",
      backgroundImage: "none",
      opacity: "1",
      boxShadow: "none",
    }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (listeners.get(type) === fn) listeners.delete(type);
    },
  };

  const updates = [];
  const Actor = loadActor({
    Services: {
      locale: { appLocaleAsBCP47: "en" },
      appinfo: { OS: "WINNT" },
      scriptSecurityManager: { getSystemPrincipal: () => ({}) },
    },
    Cu: { waiveXrays: (v) => v, Sandbox: () => ({}) },
  });
  const actor = new Actor();
  actor.document = document;
  actor.contentWindow = window;
  actor.sendAsyncMessage = (name, data) => {
    if (name === "pick_update") updates.push(data);
  };
  const send = (name, data = {}) => actor.receiveMessage({ name, data });
  const emit = (type, args = {}) => {
    const event = {
      type,
      isTrusted: true,
      preventDefault() {
        this.prevented = true;
      },
      stopImmediatePropagation() {
        this.stopped = true;
      },
      ...args,
    };
    listeners.get(type)?.(event);
    return event;
  };
  const hover = (node) => {
    hit = node;
    emit("mousemove", { clientX: node.rect.left + 2, clientY: node.rect.top + 2 });
  };
  const click = (node) => {
    hover(node);
    emit("mousedown", { button: 0, clientX: node.rect.left + 2, clientY: node.rect.top + 2 });
    emit("mouseup", { button: 0, clientX: node.rect.left + 2, clientY: node.rect.top + 2 });
    emit("click", { button: 0 });
  };
  return { card, title, btn, icon, cancel, updates, listeners, send, emit, hover, click, document, Node, body };
}

test("continuous live pick keeps page active after selecting, walks full DOM tree with arrows, and supports region drag", async () => {
  const h = treeHarness();
  const started = await h.send("pick_start", { continuous: true });
  assert.deepEqual(started, { started: true });

  // why: First click opens compose immediately without stopping page listeners.
  h.click(h.icon);
  assert.equal(h.listeners.size > 0, true);
  assert.equal(h.updates.at(-1).items.length, 1);
  assert.equal(h.updates.at(-1).items[0].label, "span#icon");
  assert.match(h.updates.at(-1).items[0].breadcrumb, /section#card > button#save > span#icon/);

  // why: Arrow keys immediately adjust the picked element in-place (parent, sibling, child).
  h.emit("keydown", { key: "ArrowUp" });
  assert.equal(h.updates.at(-1).items[0].label, "button#save");
  h.emit("keydown", { key: "ArrowRight" });
  assert.equal(h.updates.at(-1).items[0].label, "button#cancel");
  h.emit("keydown", { key: "ArrowLeft" });
  assert.equal(h.updates.at(-1).items[0].label, "button#save");
  h.emit("keydown", { key: "ArrowDown" });
  assert.equal(h.updates.at(-1).items[0].label, "span#icon");
  h.emit("keydown", { key: "ArrowUp" });
  assert.equal(h.updates.at(-1).items[0].label, "button#save");

  // why: ArrowDown descends into a container's first visible child even without prior ArrowUp.
  h.click(h.card);
  assert.equal(h.updates.at(-1).items.length, 2);
  h.emit("keydown", { key: "ArrowDown" });
  assert.equal(h.updates.at(-1).items[1].label, "h2#title");

  // why: Dragging a rectangle adds a region item alongside selected DOM elements.
  h.emit("mousedown", { button: 0, clientX: 15, clientY: 15 });
  h.emit("mousemove", { clientX: 250, clientY: 120 });
  h.emit("mouseup", { button: 0, clientX: 250, clientY: 120 });
  h.emit("click", { button: 0 });
  assert.equal(h.updates.at(-1).items.length, 3);
  assert.equal(h.updates.at(-1).items[2].kind, "region");

  // why: Enter requests focusing the Island note instead of ending the live picker.
  h.emit("keydown", { key: "Enter" });
  assert.equal(h.updates.at(-1).focusNote, true);

  // why: Removing item 1 leaves element + region; snapshot returns full context for both.
  await h.send("pick_remove", { index: 1 });
  assert.equal(h.updates.at(-1).items.length, 2);
  const snap = await h.send("pick_snapshot");
  assert.equal(snap.items.length, 2);
  assert.equal(snap.items[0].selector, "#save");
  assert.equal(snap.items[1].kind, "region");
  assert.equal(snap.items[1].rect.width, 235);
  assert(snap.items[1].elements.some((el) => el.selector === "#save"));
  assert.equal(h.listeners.size, 0);
});

test("R toggles explicit region mode and Escape exits region mode before cancelling", async () => {
  const h = treeHarness();
  await h.send("pick_start", { continuous: true });
  h.emit("keydown", { key: "r" });
  assert.equal(h.updates.at(-1).regionMode, true);
  h.emit("keydown", { key: "Escape" });
  assert.equal(h.updates.at(-1).regionMode, false);
  assert.equal(h.updates.at(-1).cancelled, undefined);
  assert.equal(h.listeners.size > 0, true);
  h.emit("keydown", { key: "Escape" });
  assert.equal(h.updates.at(-1).cancelled, true);
  assert.equal(h.listeners.size, 0);
});

test("Picks formats region messages and preserves live compose flow through send", async () => {
  const composeCalls = [];
  const copied = [];
  const win = { gBrowser: { tabContainer: { addEventListener() {}, removeEventListener() {} } } };
  const docGlobal = {};
  const browser = {
    browserId: 7,
    focus() {},
    browsingContext: { currentWindowGlobal: docGlobal },
  };
  const picks = new Picks({
    L: (en) => en,
    channels: { target: () => null },
    inbox: { send: async () => "missing" },
    targets: () => [],
    sentNotice: () => "",
    theme: themes.agentTheme,
    pickedTabs: new Set(),
    island: {
      picking() {},
      compose(...args) {
        composeCalls.push(args);
      },
      sent() {},
      pickEnded() {},
    },
    maxEdge: 1600,
    shotsDir: "/tmp/picks",
    hasAccess: () => false,
    assertSiteAccess() {},
    logError() {},
    sleep: async () => {},
    copy: (value) => copied.push(value),
  });
  picks.shot = async () => "/tmp/picks/region.png";
  picks.pageQuery = async (_browser, name) => {
    if (name === "pick_start") return { started: true };
    if (name === "pick_snapshot") {
      return {
        kind: "region",
        url: "https://fixture.test/app",
        title: "App",
        label: "Region 200×100",
        selector: "#save",
        rect: { x: 10, y: 20, width: 200, height: 100 },
        viewport: { width: 800, height: 600, scrollX: 0, scrollY: 0, dpr: 1 },
        styles: {},
        elements: [{ label: "button#save", selector: "#save", role: "button", name: "Save", text: "Save" }],
      };
    }
    return null;
  };

  await picks.start(win, { browser });
  picks.onUpdate({
    browserId: 7,
    isTop: true,
    items: [{ id: 1, kind: "region", label: "Region 200×100", breadcrumb: "200×100" }],
  });
  assert.equal(composeCalls.length, 1);
  assert.equal(composeCalls[0][5].preserveDraft, true);
  assert.equal(composeCalls[0][5].autoFocus, false);

  await picks.send("Check alignment in this box", "", []);
  assert.equal(copied.length, 1);
  assert.match(copied[0], /Region: 200×100 at \(10, 20\)/);
  assert.match(copied[0], /Elements in region:/);
  assert.match(copied[0], /- #save \(button "Save"\)/);
  assert.match(copied[0], /Screenshot: \/tmp\/picks\/region\.png/);
});

test("distinct colors are assigned per pick slot and the 9th pick shows a persistent warning in the hint bar", async () => {
  const h = treeHarness();
  const extra = Array.from({ length: 9 }, (_, i) => {
    const el = new h.Node("button", `slot-${i}`);
    el.rect = { left: 10 + i * 20, top: 140, width: 18, height: 18 };
    el.ownerDocument = h.document;
    h.body.append(el);
    return el;
  });
  await h.send("pick_start", { continuous: true });
  for (let i = 0; i < 8; i++) h.click(extra[i]);
  const eight = h.updates.at(-1).items;
  assert.equal(eight.length, 8);
  assert.equal(new Set(eight.map((item) => item.color)).size, 8);

  // why: Clicking a 9th item surfaces the limit warning inside .hint so hover mousemove cannot wipe it.
  h.click(extra[8]);
  h.hover(extra[0]);
  const shadow = h.document.documentElement.children.find((n) => n.localName === "geckobridge-pick").shadow;
  const hint = shadow.children.find((n) => n.className === "hint");
  const warn = hint.children.find((n) => n.className === "warn");
  assert.equal(warn.hidden, false);
  assert.match(warn.textContent, /8/);

  // why: Removing one slot frees its color without reshuffling remaining items' colors.
  const removedColor = eight[1].color;
  const keptColor = eight[2].color;
  await h.send("pick_remove", { index: 1 });
  const seven = h.updates.at(-1).items;
  assert.equal(seven[1].color, keptColor);
  h.click(extra[8]);
  assert.equal(h.updates.at(-1).items.at(-1).color, removedColor);
});

test("live compose starts collapsed as a single pill, expands manually or on Enter, and preserves per-item notes", async () => {
  const originalServices = globalThis.Services;
  const originalChromeUtils = globalThis.ChromeUtils;
  globalThis.Services = { locale: { appLocaleAsBCP47: "en" }, io: { newURI: (x) => x } };
  globalThis.ChromeUtils = { importESModule };
  try {
    const { Island } = await import("../browser/Island.sys.mjs");
    class El {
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
      focus() {
        this.focused = true;
      }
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
    const documentElement = new El();
    const win = {
      document: { documentElement, createElementNS: () => new El() },
      windowUtils: { loadSheet() {}, removeSheet() {}, AUTHOR_SHEET: 1 },
      gBrowser: { tabContainer: new El() },
      addEventListener() {},
      removeEventListener() {},
    };
    const browser = { ownerDocument: { defaultView: win }, currentURI: { host: "example.test" } };
    const sent = [];
    const island = new Island({ send: (...args) => sent.push(args) }, { setTimeout: () => 1, clearTimeout() {} });
    island.attach(win);
    const el = documentElement.children[0];
    const items = [
      { id: 1, kind: "element", label: "button#a", breadcrumb: "div > button#a", color: "#f97316", fg: "#fff" },
      { id: 2, kind: "element", label: "button#b", breadcrumb: "div > button#b", color: "#38bdf8", fg: "#0b1120" },
    ];
    island.compose(browser, "2/8 selected", [], "", 2, {
      items,
      activeIndex: 1,
      preserveDraft: true,
      autoFocus: false,
    });
    assert(el.attrs.has("pick-collapsible"));
    assert(el.attrs.has("pick-collapsed"), "starts collapsed so the page stays unobstructed while picking");

    // why: Enter (focusPickNote) expands the drawer and focuses the note textarea.
    island.focusPickNote();
    assert(!el.attrs.has("pick-collapsed"));
    const rows = el.querySelector(".element-notes").children;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].querySelector(".number").style.background, "#f97316");
    assert.equal(rows[1].querySelector(".number").style.background, "#38bdf8");
    const firstField = rows[0].querySelector(".pick-item-note");
    assert.equal(firstField.hidden, true, "per-item note stays compact until toggled");
    rows[0].querySelector(".note-btn").listeners.get("click")();
    assert.equal(firstField.hidden, false);
    firstField.value = "Fix padding";

    // why: Folding via toggle button hides compose and keeps drafted per-item note across live updates.
    el.querySelector(".pick-toggle").listeners.get("click")();
    assert(el.attrs.has("pick-collapsed"));
    island.compose(browser, "2/8 selected", [], "", 2, {
      items,
      activeIndex: 1,
      preserveDraft: true,
      autoFocus: false,
    });
    assert(el.attrs.has("pick-collapsed"));
    assert.equal(el.querySelector(".element-notes").children[0].querySelector(".pick-item-note").value, "Fix padding");
    island.destroy();
  } finally {
    globalThis.Services = originalServices;
    globalThis.ChromeUtils = originalChromeUtils;
  }
});
