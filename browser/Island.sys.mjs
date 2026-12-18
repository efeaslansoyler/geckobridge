const { agentTheme } = ChromeUtils.importESModule(
  new URL("./Agent.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);
const { build, localize, render, renderCompose, lockCompose } = ChromeUtils.importESModule(
  new URL("./IslandView.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);
const { ISLAND_ID, ISLAND_CSS, PREVIEW_WIDTH } = ChromeUtils.importESModule(
  new URL("./IslandStyle.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);

const HIDE_AFTER = 4000;
const PREVIEW_EVERY = 400;
// why: An agent often thinks longer than HIDE_AFTER between its calls, and the user must still reach the row.
const STAY_ON_TAB = 120_000;
const SWITCH_EVERY = 1500;
const RECENT = 1200;
const UNPIN_AFTER = 5000;
const MAX_ICONS = 5;
const MAX_TIMELINE_STEPS = 6;
const HOLD_REFRESH = 30_000;
const OPEN_FOR = 4000;
const HOVER_IN = 150;
const HOVER_OUT = 400;
const SENT_FOR = 2500;

const splitText = (text) => (text.includes(" — ") ? text.split(" — ") : ["", text]);

function iconOf(browser) {
  try {
    const win = browser?.ownerDocument?.defaultView;
    return win?.gBrowser.getIcon(win.gBrowser.getTabForBrowser(browser)) ?? null;
  } catch {
    return null;
  }
}

export class Island {
  #agent = agentTheme({ id: "claude" });
  #windows = new Map();
  #sheet = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(ISLAND_CSS));
  #state = "hidden";
  #text = "";
  #message = "";
  #browser = null;
  #workers = new Map();
  #lastOn = new WeakMap();
  #drafts = new WeakMap();
  #steps = new WeakMap();
  #nextStep = 1;
  #shownWorker = null;
  #switchedAt = 0;
  // why: Manual row selection must stay in place while the user examines it.
  #pinned = false;
  #hovering = false;
  #unpinTimer = null;
  #renderTimer = null;
  #renderAt = 0;
  #cards = [];
  #nextCard = 1;
  #shownCard = null;
  #unseen = false;
  #dialogLook = null;
  #look = null;
  // why: Keep the underlying agent state while the user finishes their pick.
  #pick = null;
  #pickTimer = null;
  #fresh = false;
  #review = null;
  #mode = "auto";
  #layout = "island";
  #actions;
  #L;
  #setTimeout;
  #clearTimeout;

  constructor(actions, { setTimeout, clearTimeout }) {
    this.#actions = actions;
    this.#L = actions.L ?? ((en) => en);
    this.#setTimeout = setTimeout;
    this.#clearTimeout = clearTimeout;
  }

  attach(win) {
    if (this.#windows.has(win) || !win.gBrowser) return;
    win.windowUtils.loadSheet(this.#sheet, win.windowUtils.AUTHOR_SHEET);
    const parts = build(win, this.#hooks(win));
    parts.el.id = ISLAND_ID;
    win.document.documentElement.append(parts.el);

    // why: Listen in browser chrome so Stop works while the page has focus.
    const onKey = (event) => {
      if (!event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) return;
      try {
        this.#actions.readConfig();
      } catch {
        // why: Keep Stop available with the last valid shortcut while config edits are incomplete.
      }
      const { stop, pick } = this.#actions.shortcuts();
      const stopping = this.#actions.matchesShortcut(event, stop);
      if (stopping ? this.#state === "stopped" : !this.#actions.matchesShortcut(event, pick)) return;
      event.preventDefault();
      event.stopPropagation();
      if (stopping) this.#actions.stop();
      else this.#actions.pick(win);
    };
    win.addEventListener("keydown", onKey, true);
    const onResize = () => this.#place(win);
    win.addEventListener("resize", onResize);
    const onTabSelect = () => this.#render();
    win.gBrowser.tabContainer.addEventListener("TabSelect", onTabSelect);
    win.addEventListener("activate", onTabSelect);
    win.addEventListener("deactivate", onTabSelect);
    const onUnload = () => this.detach(win);
    win.addEventListener("unload", onUnload);
    if (win.ResizeObserver) {
      parts.observer = new win.ResizeObserver((entries) => {
        if (entries.some(({ target }) => target === win.gBrowser.tabpanels)) this.#place(win);
        this.#actions.onRender?.();
      });
      parts.observer.observe(parts.el);
      parts.observer.observe(win.gBrowser.tabpanels);
    }
    this.#windows.set(win, Object.assign(parts, { onKey, onResize, onTabSelect, onUnload }));
    this.#render();
  }

  // why: What the user does in one window's island; the view calls these and knows nothing about agents.
  #hooks(win) {
    const goTo = (browser) => {
      if (!this.#pick && browser) this.#actions.goTo(browser);
    };
    const goToMain = () => {
      const card = this.#card();
      goTo((card && this.#stateNow() === "ask" ? card.browser : this.#browser)?.deref());
    };
    const togglePickDrawer = () => {
      if (this.#pick?.mode !== "compose") return;
      this.#pick.expanded = !this.#pick.expanded;
      this.#render();
      if (this.#pick.expanded) this.#windows.get(win)?.note.focus();
    };
    const setOpen = (reason, on) => {
      const parts = this.#windows.get(win);
      if (!parts || parts[reason] === on) return;
      parts[reason] = on;
      const waiting = this.#waiting();
      // why: The card has been looked at, so it closes as soon as the user leaves it.
      if (on && waiting) waiting.left = 0;
      this.#render();
    };
    let hoverTimer = null;
    const giveBack = () => {
      const browser = win.gBrowser.selectedBrowser;
      const note = this.#drafts.get(browser) ?? "";
      this.#drafts.delete(browser);
      const { backField } = this.#windows.get(win);
      backField.value = "";
      backField.blur();
      // why: The row stays to show that the agent has the tab again, however long the user had it.
      const here = this.#here(win);
      if (here) this.#lastOn.set(browser, { session: here.session, agent: here.agent, at: Date.now() });
      this.#actions.giveBack(browser, note);
      this.#render();
    };
    return {
      L: this.#L,
      setTimeout: this.#setTimeout,
      clearTimeout: this.#clearTimeout,
      toggleMode: () => this.#actions.toggleMode(),
      toggleStop: () => {
        if (this.#state === "stopped") this.#actions.resume();
        else this.#actions.stop();
      },
      bridgeStatus: () => this.#actions.bridgeStatus?.(),
      reloadBridge: () => this.#actions.reloadBridge(),
      openMain: () => {
        if (this.#pick?.mode === "compose") togglePickDrawer();
        else goToMain();
      },
      goToMain,
      goToWorker: () => goTo(this.#worker()?.browser.deref()),
      goToPreview: () => goTo(this.#previewBrowser()),
      popOut: () => {
        const browser = this.#previewBrowser();
        if (!browser) return;
        this.#stopPreview(win);
        this.#actions.popOut?.(browser);
      },
      openHistory: () => {
        this.#stopPreview(win);
        this.#actions.openHistory?.(win);
      },
      toggleTimeline: () => {
        const parts = this.#windows.get(win);
        if (!parts) return;
        parts.tlOpen = !(parts.tlOpen ?? this.#layout === "sidebar");
        this.#render();
      },
      toggleFold: () => {
        const parts = this.#windows.get(win);
        parts.folded = !parts.folded;
        this.#render();
      },
      focus: (on) => setOpen("focused", on),
      hover: (on) => {
        this.#hovering = on;
        this.#clearTimeout(hoverTimer);
        hoverTimer = this.#setTimeout(() => setOpen("hovered", on), on ? HOVER_IN : HOVER_OUT);
        this.#clearTimeout(this.#unpinTimer);
        if (on) return this.#startPreview(win);
        this.#stopPreview(win);
        this.#unpinTimer = this.#setTimeout(() => {
          this.#pinned = false;
          this.#render();
        }, UNPIN_AFTER);
      },
      stepWorker: (step) => this.#stepWorker(step),
      selectWorker: (session) => this.#selectWorker(session),
      releaseHold: () => {
        const browser = this.#worker()?.browser.deref();
        if (browser) this.#actions.releaseHold?.(browser);
        this.#render();
      },
      toggleTake: () => {
        const browser = win.gBrowser.selectedBrowser;
        if (this.#actions.takeover?.(browser)?.taken) return giveBack();
        this.#actions.takeOver(browser);
        this.#render();
      },
      giveBack,
      draftBackNote: (note) => this.#drafts.set(win.gBrowser.selectedBrowser, note),
      stepCard: (step) => this.#stepCard(step),
      // why: Note editing must retain the arrow keys.
      cardKey: (event) => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key) || this.#stateNow() !== "ask") return;
        if (["TEXTAREA", "INPUT", "SELECT"].includes(event.target?.tagName?.toUpperCase())) return;
        event.preventDefault();
        this.#stepCard(event.key === "ArrowLeft" ? -1 : 1);
      },
      // why: Bind an answer to the card being displayed, including tab-less questions.
      answer: (result, note, ...choice) => {
        const card = this.#card();
        if (!card || this.#stateNow() !== "ask") return;
        if (card.browser && !card.browser.deref()) return;
        this.#actions.answer(card.key, result, note, ...choice);
      },
      answerRecording: (result, ...choice) => {
        const browser = this.#browser?.deref();
        if (browser) this.#actions.answer(browser, result, "", ...choice);
      },
      reviewChanged: () => {
        if (!this.#review) return;
        this.#review.version++;
        this.#render();
      },
      togglePickDrawer,
      cancelPick: () => this.#actions.cancelPick(),
      removePick: (index) => this.#actions.removePick(index),
      stepPick: (index, dir) => this.#actions.stepPick(index, dir),
      selectTarget: (id) => {
        if (this.#pick?.mode !== "compose" || this.#pick.sending) return;
        this.#pick.targetId = id;
        const selected = this.#pick.targets.find((t) => t.id === id);
        this.#pick.agent = selected?.agent ?? agentTheme(null);
        this.#actions.selectTarget?.(selected);
        this.#render();
      },
      submit: (note, elementNotes) => {
        if (this.#pick?.mode !== "compose") return;
        const parts = this.#windows.get(win);
        if ((note || elementNotes.some(Boolean)) && !this.#pick.sending) {
          this.#pick.sending = true;
          lockCompose(parts);
          this.#actions.send(note, this.#pick.targetId, elementNotes);
        } else parts.note.focus();
      },
    };
  }

  localize() {
    for (const parts of this.#windows.values()) localize(parts);
  }

  detach(win) {
    const parts = this.#windows.get(win);
    if (!parts) return;
    this.#windows.delete(win);
    parts.previewing = false;
    try {
      parts.observer?.disconnect();
      win.removeEventListener("unload", parts.onUnload);
      parts.el.remove();
      win.removeEventListener("keydown", parts.onKey, true);
      win.removeEventListener("resize", parts.onResize);
      win.gBrowser.tabContainer.removeEventListener("TabSelect", parts.onTabSelect);
      win.removeEventListener("activate", parts.onTabSelect);
      win.removeEventListener("deactivate", parts.onTabSelect);
      win.windowUtils.removeSheet(this.#sheet, win.windowUtils.AUTHOR_SHEET);
    } catch {}
  }

  destroy() {
    this.#clearTimeout(this.#pickTimer);
    this.#clearTimeout(this.#unpinTimer);
    this.#clearTimeout(this.#renderTimer);
    this.#clearTimeout(this.#look?.timer);
    for (const worker of this.#workers.values()) this.#clearTimeout(worker.ending);
    for (const win of [...this.#windows.keys()]) this.detach(win);
  }

  get state() {
    return this.#pick ? this.#pick.mode : this.#stateNow();
  }

  #stateNow() {
    if (["stopped", "recording", "review", "dialog"].includes(this.#state)) return this.#state;
    if (this.#cards.length) return "ask";
    return this.#workers.size || this.#hereNow() ? "working" : "hidden";
  }

  refresh() {
    this.#render();
  }

  setAgent(agent) {
    this.#agent = agentTheme(agent);
    this.#render();
  }

  working(browser, text, { session = "", agent = this.#agent } = {}) {
    if (this.#state === "stopped") return;
    const worker = this.#workers.get(session) ?? { session };
    this.#clearTimeout(worker.ending);
    Object.assign(worker, { agent: agentTheme(agent), browser: new WeakRef(browser), text, at: Date.now() });
    worker.ending = null;
    this.#workers.set(session, worker);
    this.#lastOn.set(browser, { session, agent: worker.agent, at: worker.at });
    this.#render();
  }

  // why: Keep the preview on screen while the user is watching it.
  finished(session = "") {
    const worker = this.#workers.get(session);
    if (!worker) return;
    this.#clearTimeout(worker.ending);
    const last = this.#lastOn.get(worker.browser.deref());
    if (last?.session === session) last.at = Date.now();
    const end = () => {
      if (this.#hovering && this.#shownWorker === session) {
        worker.ending = this.#setTimeout(end, HIDE_AFTER);
        return;
      }
      this.#workers.delete(session);
      this.#render();
    };
    worker.ending = this.#setTimeout(end, HIDE_AFTER);
  }

  // why: The row of the tab the user looks at, also while its agent thinks, so that taking over stays in reach.
  #here(win) {
    const L = this.#L;
    const browser = win?.gBrowser?.selectedBrowser;
    const state = browser && this.#actions.takeover?.(browser);
    if (!state) return null;
    const last = this.#lastOn.get(browser);
    const left = last ? last.at + STAY_ON_TAB - Date.now() : 0;
    if (!state.taken) {
      const active = [...this.#workers.values()].filter((w) => w.browser.deref() === browser);
      if (active.length) return active.reduce((a, b) => (b.at > a.at ? b : a));
      if (left <= 0) return null;
      this.#later(left);
    }
    let host = "";
    try {
      host = browser.currentURI.host;
    } catch {}
    const { session, agent } = last ?? state;
    const doing = state.taken
      ? L("you have control", "kontrol sende")
      : this.#workers.has(session)
        ? L("working in another tab", "başka sekmede çalışıyor")
        : L("waiting", "bekliyor");
    return {
      session,
      agent: agentTheme(agent),
      browser: new WeakRef(browser),
      text: `${host} — ${doing}`,
      at: last?.at ?? 0,
      taken: state.taken,
    };
  }

  #hereNow() {
    const active = Services.focus?.activeWindow;
    return this.#here(this.#windows.has(active) ? active : Services.wm?.getMostRecentWindow?.("navigator:browser"));
  }

  #rows(here = this.#hereNow()) {
    const rows = new Map(this.#workers);
    if (here) rows.set(here.session, here);
    return rows;
  }

  // why: Limit automatic switches so multiple busy agents do not make the row flicker.
  #worker(here = this.#hereNow(), rows = this.#rows(here)) {
    const workers = [...rows.values()];
    if (!workers.length) return null;
    if (here && !(this.#pinned || this.#hovering)) {
      this.#shownWorker = here.session;
      return here;
    }
    let shown = rows.get(this.#shownWorker);
    if (shown && (this.#pinned || this.#hovering)) return shown;
    const latest = workers.reduce((a, b) => (b.at > a.at ? b : a));
    const wait = SWITCH_EVERY - (Date.now() - this.#switchedAt);
    if (!shown || (latest !== shown && wait <= 0)) {
      shown = latest;
      this.#shownWorker = latest.session;
      this.#switchedAt = Date.now();
    } else if (latest !== shown) this.#later(wait);
    return shown;
  }

  #stepWorker(step) {
    const workers = [...this.#rows().values()];
    if (workers.length < 2) return;
    const shown = this.#worker().session;
    const i = workers.findIndex((w) => w.session === shown);
    this.#selectWorker(workers[(i + step + workers.length) % workers.length].session);
  }

  #selectWorker(session) {
    this.#shownWorker = session;
    this.#pinned = true;
    this.#switchedAt = Date.now();
    this.#render();
  }

  // why: Keep the earliest pending redraw so later actions cannot postpone it indefinitely.
  #later(ms) {
    const at = Date.now() + Math.max(ms, 50);
    if (this.#renderTimer && this.#renderAt <= at) return;
    this.#clearTimeout(this.#renderTimer);
    this.#renderAt = at;
    this.#renderTimer = this.#setTimeout(() => {
      this.#renderTimer = null;
      this.#render();
    }, at - Date.now());
  }

  // why: With line, the answer buttons stay on the closed line, so only for cards that need no reading before the answer.
  ask(
    browser,
    text,
    message,
    done,
    labels = {},
    options = [],
    { key = browser, agent = this.#agent, session = null, line = false } = {},
  ) {
    if (this.#state === "stopped") return null;
    const card = {
      id: this.#nextCard++,
      key,
      browser: browser ? new WeakRef(browser) : null,
      text,
      message,
      done,
      labels: labels ?? {},
      options: options ?? [],
      agent: agentTheme(agent),
      session,
      line,
      left: OPEN_FOR,
    };
    this.#cards.push(card);
    if (this.#card() !== card) this.#unseen = true;
    // why: A delivery notice is transient; an active pick or draft needs priority.
    if (this.#pick?.mode === "sent") {
      this.#clearTimeout(this.#pickTimer);
      this.#pick = null;
    }
    this.#render();
    return card.id;
  }

  // why: A new question must not displace the card the user is reading.
  #card() {
    if (!this.#cards.length) return null;
    let card = this.#cards.find((c) => c.id === this.#shownCard);
    if (!card) {
      const selected = (c) => {
        const browser = c.browser?.deref();
        return browser && browser.ownerDocument?.defaultView?.gBrowser?.selectedBrowser === browser;
      };
      card = this.#cards.find(selected) ?? this.#cards[0];
      this.#shownCard = card.id;
    }
    return card;
  }

  #stepCard(step) {
    if (this.#cards.length < 2) return;
    const i = this.#cards.indexOf(this.#card());
    const next = i + step;
    if (next < 0 || next >= this.#cards.length) return;
    this.#shownCard = this.#cards[next].id;
    this.#unseen = false;
    this.#render();
  }

  askEnded(id) {
    if (id == null) return this.#recordingEnded();
    const before = this.#cards.length;
    this.#cards = this.#cards.filter((card) => card.id !== id);
    if (this.#cards.length === before) return;
    if (this.#shownCard === id) {
      this.#shownCard = null;
      this.#unseen = false;
    }
    this.#render();
  }

  recording(browser, text, message) {
    if (this.#state === "stopped") return;
    this.#state = "recording";
    this.#text = text;
    this.#message = message;
    this.#fresh = true;
    this.#browser = new WeakRef(browser);
    this.#render();
  }

  recordingProgress(text) {
    if (this.#state !== "recording") return;
    this.#text = text;
    this.#fresh = false;
    this.#render();
  }

  // why: Reuse the island answer path for recording review so Save and Cancel settle the same wait.
  review(browser, text, model) {
    if (this.#state === "stopped") return;
    this.#state = "review";
    this.#text = text;
    this.#review = { model, version: 0 };
    this.#browser = new WeakRef(browser);
    this.#render();
  }

  #recordingEnded() {
    if (!["recording", "review"].includes(this.#state)) return;
    this.#review = null;
    this.#state = "hidden";
    this.#render();
  }

  dialog(browser, text, message) {
    if (["stopped", "recording", "review"].includes(this.#state) || this.#cards.length) return;
    this.#state = "dialog";
    this.#dialogLook = { left: OPEN_FOR };
    this.#text = text;
    this.#message = message;
    this.#browser = new WeakRef(browser);
    this.#render();
  }

  dialogEnded() {
    if (this.#state !== "dialog") return;
    this.#state = "hidden";
    this.#render();
  }

  release(browser) {
    this.#lastOn.delete(browser);
    this.#drafts.delete(browser);
    this.#steps.delete(browser);
    for (const [session, worker] of this.#workers) {
      if (worker.browser.deref() !== browser) continue;
      this.#clearTimeout(worker.ending);
      this.#workers.delete(session);
    }
    if (this.#state !== "stopped" && this.#browser?.deref() === browser) {
      this.#state = "hidden";
      this.#browser = null;
    }
    this.#render();
  }

  stopped() {
    this.#state = "stopped";
    this.#text = "";
    this.#review = null;
    for (const worker of this.#workers.values()) this.#clearTimeout(worker.ending);
    this.#workers.clear();
    // why: Stop cancels the calls behind the cards, so their answers can no longer be used.
    this.#cards = [];
    this.#shownCard = null;
    this.#unseen = false;
    this.#render();
  }

  resumed() {
    this.#state = "hidden";
    this.#render();
  }

  setLayout(layout) {
    if (layout === this.#layout) return;
    this.#layout = layout;
    this.#render();
  }

  setMode(mode) {
    if (mode === this.#mode) return;
    this.#mode = mode;
    this.#render();
  }

  get pickMode() {
    return this.#pick?.mode ?? null;
  }

  picking(browser, agent = { id: "claude" }) {
    this.#clearTimeout(this.#pickTimer);
    this.#pick = { mode: "picking", browser: new WeakRef(browser), agent };
    this.#render();
  }

  compose(browser, label, targets, targetId, items, activeIndex = -1) {
    this.#clearTimeout(this.#pickTimer);
    const keep = this.#pick?.mode === "compose" && this.#pick.browser?.deref() === browser;
    const chosenId = keep && this.#pick.targetId ? this.#pick.targetId : targetId;
    const selected = targets.find((t) => t.id === chosenId);
    this.#pick = {
      mode: "compose",
      browser: new WeakRef(browser),
      label,
      targets,
      targetId: selected?.id ?? "",
      agent: selected?.agent ?? agentTheme(null),
      expanded: keep && this.#pick.expanded,
    };
    const { removePick, stepPick } = this.#actions;
    for (const parts of this.#windows.values())
      renderCompose(parts, { items, activeIndex, keep, canRemove: !!removePick, canStep: !!stepPick });
    this.#render();
  }

  focusPickNote() {
    if (this.#pick?.mode === "compose" && !this.#pick.expanded) {
      this.#pick.expanded = true;
      this.#render();
    }
    const browser = this.#pick?.browser?.deref();
    const owner = browser?.ownerDocument?.defaultView;
    this.#windows.get(owner)?.note.focus();
  }

  sent(text) {
    const browser = this.#pick?.browser;
    if (!browser) return;
    this.#pick = { mode: "sent", browser, text, agent: this.#pick.agent };
    this.#render();
    this.#clearTimeout(this.#pickTimer);
    this.#pickTimer = this.#setTimeout(() => this.pickEnded(), SENT_FOR);
  }

  pickEnded() {
    this.#clearTimeout(this.#pickTimer);
    if (!this.#pick) return;
    this.#pick = null;
    this.#render();
  }

  #mainBrowser(state) {
    if (this.#pick) return this.#pick.browser.deref();
    if (state === "ask") return this.#card()?.browser?.deref() ?? null;
    return this.#browser?.deref() ?? null;
  }

  #waiting() {
    if (this.#pick) return null;
    const state = this.#stateNow();
    return state === "ask" ? this.#card() : state === "dialog" ? this.#dialogLook : null;
  }

  // why: A request must not shrink before the user could see it.
  #countLook(waiting, browser) {
    if (this.#look) {
      this.#clearTimeout(this.#look.timer);
      this.#look.waiting.left -= Date.now() - this.#look.since;
      this.#look = null;
    }
    const active = Services.focus?.activeWindow;
    const seen = browser ? active?.gBrowser?.selectedBrowser === browser : this.#windows.has(active);
    if (!seen || !(waiting?.left > 0)) return;
    const timer = this.#setTimeout(() => this.#render(), waiting.left);
    this.#look = { waiting, since: Date.now(), timer };
  }

  recordStepStart(browser, { session = "", agent = this.#agent, tool = "", label = "", detail = "" } = {}) {
    if (!browser) return null;
    const step = {
      id: this.#nextStep++,
      session,
      agent: agentTheme(agent),
      tool,
      label: label || tool,
      detail: String(detail ?? ""),
      status: "running",
      startedAt: Date.now(),
      durationMs: null,
      error: "",
    };
    const list = this.#steps.get(browser) ?? [];
    list.push(step);
    if (list.length > MAX_TIMELINE_STEPS) list.splice(0, list.length - MAX_TIMELINE_STEPS);
    this.#steps.set(browser, list);
    this.#render();
    return step;
  }

  updateStep(step, patch = {}) {
    if (!step) return;
    if (patch.label !== undefined) step.label = String(patch.label);
    if (patch.detail !== undefined) step.detail = String(patch.detail);
    this.#render();
  }

  recordStepEnd(step, { status = "ok", durationMs = null, detail, error = "" } = {}) {
    if (!step) return;
    step.status = status;
    step.durationMs = durationMs ?? Math.max(0, Date.now() - step.startedAt);
    if (detail !== undefined) step.detail = String(detail);
    if (error) step.error = String(error);
    this.#render();
  }

  stepsOf(browser) {
    return browser ? [...(this.#steps.get(browser) ?? [])] : [];
  }

  activityOf(browser) {
    if (!browser) return null;
    const active = [...this.#workers.values()].filter((w) => w.browser.deref() === browser);
    if (active.length) {
      const latest = active.reduce((a, b) => (b.at > a.at ? b : a));
      const action = latest.text.includes(" — ") ? latest.text.split(" — ").slice(1).join(" — ") : latest.text;
      return { agent: latest.agent, action, active: true, at: latest.at };
    }
    const last = this.#lastOn.get(browser);
    return last ? { agent: last.agent, action: "", active: false, at: last.at } : null;
  }

  #previewBrowser() {
    return this.#stateNow() === "working" ? this.#worker()?.browser.deref() : this.#browser?.deref();
  }

  #shortcutTitle(action) {
    const label = action === "stop" ? this.#L("Stop all agents", "Tüm ajanları durdur") : this.#L("Cancel", "Vazgeç");
    const shortcut = this.#actions.shortcuts?.()[action];
    return label + (shortcut ? ` (${shortcut})` : "");
  }

  // why: Stop and tab-less questions need to remain actionable in every window.
  #render() {
    const L = this.#L;
    const pick = this.#pick;
    const state = pick ? pick.mode : this.#stateNow();
    const stopped = state === "stopped";
    const card = state === "ask" ? this.#card() : null;
    const here = this.#hereNow();
    const rows = this.#rows(here);
    const worker = this.#worker(here, rows);
    const browser = this.#mainBrowser(state);
    const shownBrowser = state === "working" ? worker?.browser.deref() : browser;
    const owner = shownBrowser?.ownerDocument?.defaultView;
    const waiting = this.#waiting();
    this.#countLook(waiting, browser);
    const theme = agentTheme(pick ? pick.agent : card ? card.agent : state === "working" ? worker.agent : this.#agent);
    let [siteName, action] = splitText(card ? card.text : this.#text);
    let hintText = "";
    if (pick) {
      siteName = "";
      if (pick.mode === "picking") {
        action = L("Select elements or drag a region (up to 8)", "Öğe seç ya da alan çiz (en çok 8)");
        hintText = L(
          `Click: add/remove · Drag/R: region · ↑↓←→: tree · Esc`,
          `Tık: ekle/çıkar · Sürükle/R: alan · ↑↓←→: ağaç · Esc`,
        );
      } else if (pick.mode === "compose") {
        try {
          siteName = browser.currentURI.host;
        } catch {}
        action = pick.label;
      } else action = pick.text;
    }
    const icon = iconOf(browser);
    const cardIndex = card ? this.#cards.indexOf(card) : -1;
    const all = [...rows.values()];
    const asking = (w) => (card.session ? w.session === card.session : w.browser.deref() === browser);
    const workers = card ? all.filter((w) => !asking(w)) : all;
    const rowWorker = workers.includes(worker) ? worker : workers[0];
    const now = Date.now();
    if (workers.some((w) => now - w.at < RECENT)) this.#later(RECENT);
    const workerBrowser = rowWorker?.browser.deref();
    const hold = rowWorker && workerBrowser ? this.#actions.holdOf?.(workerBrowser) : null;
    const workerHolds = hold && hold.session === rowWorker.session ? hold : null;
    // why: A hold can expire during a long-running call, so its countdown needs independent redraws.
    if (workerHolds) this.#later(HOLD_REFRESH);

    for (const [win, parts] of this.#windows) {
      const anywhere = (state === "ask" && !card?.browser) || stopped;
      const own = this.#here(win);
      const taken = own?.taken ? own : null;
      const main = anywhere || (state !== "hidden" && win === owner);
      const visible = main || !!taken;
      // why: The way to give a tab back must not depend on what the island shows about another one.
      const winState = main ? state : taken ? "working" : state;
      const winWorker = taken && (winState !== "working" || !this.#pinned) ? taken : rowWorker;
      const winRows = winWorker === taken ? [taken, ...workers.filter((w) => w.session !== taken.session)] : workers;
      const stepsOn = winState === "working" ? winWorker?.browser?.deref() : null;
      render(parts, {
        state: winState,
        layout: this.#layout,
        visible,
        stopped,
        taken: !!taken,
        fresh: state === "recording" && this.#fresh,
        theme,
        colors: main || !taken ? theme : taken.agent,
        review: this.#state === "review" && main ? this.#review : null,
        foldable: state === "review",
        waiting,
        site: siteName,
        action,
        hint: hintText,
        icon,
        pick: pick?.mode === "compose" ? pick : null,
        message: card ? card.message : this.#message,
        card: card && {
          ...card,
          index: cardIndex,
          count: this.#cards.length,
          unseen: this.#unseen,
          others: this.#cards
            .filter((c) => c !== card)
            .slice(0, 3)
            .map((c) => c.agent),
        },
        buttonsOnLine: state === "dialog" || !!card?.line,
        canGo: !!browser && win.gBrowser.selectedBrowser !== browser,
        mode: this.#mode,
        stopTitle: this.#shortcutTitle("stop"),
        pickTitle: this.#shortcutTitle("pick"),
        worker: this.#workerModel(winWorker, winWorker === rowWorker ? workerHolds : null, winRows, now),
        take: this.#takeModel(win, winWorker),
        steps: stepsOn ? (this.#steps.get(stepsOn) ?? []) : [],
        history: !!this.#actions.openHistory,
      });
      if (visible) this.#place(win);
      parts.el.hidden = !visible;
    }
    this.#actions.onRender?.();
  }

  #workerModel(worker, hold, workers, now) {
    if (!worker) return null;
    const [site, action] = splitText(worker.text);
    const shown = workers.slice(0, MAX_ICONS);
    if (!shown.includes(worker)) shown[MAX_ICONS - 1] = worker;
    const iconModel = (w) => {
      const browser = w.browser.deref();
      return {
        session: w.session,
        agent: w.agent,
        on: w === worker,
        recent: w !== worker && now - w.at < RECENT,
        locked: !!browser && this.#actions.holdOf?.(browser)?.session === w.session,
      };
    };
    return {
      agent: worker.agent,
      site,
      action,
      icon: iconOf(worker.browser.deref()),
      hold,
      icons: workers.length < 2 ? null : shown.map(iconModel),
      more: workers.length - shown.length,
    };
  }

  #takeModel(win, worker) {
    const browser = win.gBrowser.selectedBrowser;
    const here = !!browser && worker?.browser.deref() === browser;
    return {
      browser,
      takeover: here ? this.#actions.takeover?.(browser) : null,
      draft: this.#drafts.get(browser) ?? "",
    };
  }

  #startPreview(win) {
    const parts = this.#windows.get(win);
    if (!parts || parts.previewing) return;
    parts.previewing = true;
    parts.el.setAttribute("previewing", "true");
    this.#render();
    this.#previewLoop(parts);
  }

  #stopPreview(win) {
    const parts = this.#windows.get(win);
    if (!parts) return;
    parts.previewing = false;
    parts.el.removeAttribute("previewing");
  }

  async #previewLoop(parts) {
    while (parts.previewing) {
      const browser = this.#previewBrowser();
      const wg = browser?.browsingContext?.currentWindowGlobal;
      if (wg && this.#state !== "stopped") {
        try {
          const width = browser.getBoundingClientRect().width || 1;
          const dpr = browser.ownerDocument.defaultView.devicePixelRatio;
          const bitmap = await wg.drawSnapshot(null, (PREVIEW_WIDTH * dpr) / width, "white");
          if (parts.previewing) {
            parts.canvas.width = bitmap.width;
            parts.canvas.height = bitmap.height;
            parts.canvas.getContext("2d").drawImage(bitmap, 0, 0);
          }
          bitmap.close();
        } catch {}
      }
      await new Promise((r) => this.#setTimeout(r, PREVIEW_EVERY));
    }
  }

  // why: Anchor to the page area so compact mode can hide the toolbar without moving the island.
  #place(win) {
    const parts = this.#windows.get(win);
    const panels = win.gBrowser?.tabpanels;
    if (!parts || !panels) return;
    const r = panels.getBoundingClientRect();
    for (const key of ["top", "left", "right", "bottom", "width", "height"])
      parts.el.style.setProperty(`--_gb-panel-${key}`, `${r[key]}px`);
  }
}
