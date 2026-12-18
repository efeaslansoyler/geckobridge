const { agentTheme, applyTheme, agentIcon } = ChromeUtils.importESModule(
  new URL("./Agent.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);

const XHTML = "http://www.w3.org/1999/xhtml";

const ID = "geckobridge-pip";
const DEFAULT_WIDTH = 360;
const MIN_WIDTH = 240;
const MAX_WIDTH = 680;
const MARGIN = 14;
const ACTIVE_MS = 250;
const IDLE_MS = 650;

const CSS = `
  #${ID} {
    position: fixed;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    border-radius: var(--geckobridge-radius, 14px);
    overflow: hidden;
    background: var(--geckobridge-surface, rgba(14, 14, 14, 0.94));
    color: var(--geckobridge-text, #f3f3f3);
    box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(255, 255, 255, 0.14);
    font: menu;
    font-size: 12px;
    user-select: none;
    -moz-window-dragging: no-drag;
    transition: opacity 0.18s ease, transform 0.18s ease;

    &[hidden] {
      display: none !important;
    }

    & .stage {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      background: #0b0b0b;
      cursor: grab;
      overflow: hidden;
    }

    &[dragging] .stage {
      cursor: grabbing;
    }

    & canvas {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
      pointer-events: none;
    }

    & .badge {
      position: absolute;
      top: 8px;
      left: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
      max-width: calc(100% - 16px);
      padding: 3px 9px 3px 7px;
      border-radius: 999px;
      background: var(--geckobridge-surface, rgba(14, 14, 14, 0.78));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
      pointer-events: none;
      transition: opacity 0.15s ease;
    }

    &:hover .badge,
    &[dragging] .badge,
    &[resizing] .badge,
    &[paused] .badge {
      opacity: 0;
    }

    & .dot {
      flex: none;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--geckobridge-agent-accent, #d97757);
      box-shadow: 0 0 8px var(--geckobridge-agent-accent, #d97757);
    }

    & .badge-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 11px;
      opacity: 0.92;
    }

    & .overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.16s ease;
    }

    &:hover .overlay,
    &:focus-within .overlay,
    &[paused] .overlay {
      opacity: 1;
    }

    & .top {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 8px 8px 18px 10px;
      background: linear-gradient(to bottom, rgba(10, 10, 10, 0.88), rgba(10, 10, 10, 0));
      pointer-events: auto;
    }

    & .agent-icon {
      flex: none;
      width: 14px;
      height: 14px;
      background: center / contain no-repeat;
    }

    & .meta {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: baseline;
      gap: 6px;
      overflow: hidden;
    }

    & .host {
      flex: none;
      max-width: 45%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
      color: #fff;
    }

    & .action {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      opacity: 0.78;
      font-size: 11.5px;
    }

    & .paused-banner {
      display: none;
      align-self: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--geckobridge-surface, rgba(14, 14, 14, 0.86));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
      font-weight: 600;
      font-size: 11.5px;
    }

    &[paused] .paused-banner {
      display: block;
    }

    & .bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 18px 22px 8px 8px;
      background: linear-gradient(to top, rgba(10, 10, 10, 0.9), rgba(10, 10, 10, 0));
      pointer-events: auto;
    }

    & .group {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    & button {
      appearance: none;
      border: 0;
      border-radius: 8px;
      height: 24px;
      padding: 0 8px;
      background: var(--geckobridge-fill, rgba(255, 255, 255, 0.13));
      color: var(--geckobridge-text, #f3f3f3);
      font: inherit;
      font-size: 11.5px;
      cursor: pointer;
      white-space: nowrap;

      &:hover {
        background: var(--geckobridge-fill-hover, rgba(255, 255, 255, 0.24));
      }
      &:disabled {
        opacity: 0.35;
        cursor: default;
      }
    }

    & button.icon-btn {
      width: 24px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }

    & button.follow[on] {
      background: rgba(var(--geckobridge-agent-rgb, 217, 119, 87), 0.32);
      color: #fff;
      box-shadow: inset 0 0 0 1px var(--geckobridge-agent-accent, #d97757);
    }

    & button.stop {
      background: rgba(220, 68, 68, 0.82);
      color: #fff;
      &:hover {
        background: rgba(235, 76, 76, 0.95);
      }
    }

    &[paused] button.stop {
      background: var(--geckobridge-agent-accent, #d97757);
      color: var(--geckobridge-agent-foreground, #fff);
    }

    & .count {
      font-size: 11px;
      opacity: 0.85;
      padding: 0 2px;
      white-space: nowrap;
    }

    & .resize {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 18px;
      height: 18px;
      cursor: nwse-resize;
      pointer-events: auto;
      opacity: 0.55;
      background: linear-gradient(
        135deg,
        transparent 45%,
        rgba(255, 255, 255, 0.55) 45%,
        rgba(255, 255, 255, 0.55) 55%,
        transparent 55%,
        transparent 70%,
        rgba(255, 255, 255, 0.55) 70%,
        rgba(255, 255, 255, 0.55) 80%,
        transparent 80%
      );

      &:hover {
        opacity: 0.95;
      }
    }
  }
`;

export class AgentPip {
  #actions;
  #setTimeout;
  #clearTimeout;
  #windows = new Map();
  #sheet;
  #open = false;
  #follow = true;
  #target = null;
  #timer = null;
  #capturing = false;
  #geometry;

  constructor(actions, timers, geometry = {}) {
    this.#actions = actions;
    this.#setTimeout = timers.setTimeout;
    this.#clearTimeout = timers.clearTimeout;
    this.#geometry = geometry;
    this.#geometry.width ??= DEFAULT_WIDTH;
    this.#geometry.right ??= MARGIN;
    this.#geometry.bottom ??= MARGIN;
    this.#sheet = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(CSS));
  }

  get isOpen() {
    return this.#open;
  }

  watching(browser) {
    return this.#open && !!browser && this.#resolvedEntry()?.browser === browser;
  }

  attach(win) {
    const L = this.#actions.L ?? ((en) => en);
    if (this.#windows.has(win)) return;
    const doc = win.document;
    const node = (tag, cls, text = "") => {
      const el = doc.createElementNS(XHTML, tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    win.windowUtils.loadSheet(this.#sheet, win.windowUtils.AUTHOR_SHEET);

    const el = node("div");
    el.id = ID;
    el.hidden = true;
    el.setAttribute("role", "region");

    const stage = node("div", "stage");
    const canvas = node("canvas");
    const badge = node("div", "badge");
    const dot = node("span", "dot");
    const badgeText = node("span", "badge-text");
    badge.append(dot, badgeText);

    const overlay = node("div", "overlay");
    const top = node("div", "top");
    const agentIconEl = node("span", "agent-icon");
    const meta = node("span", "meta");
    const host = node("span", "host");
    const action = node("span", "action");
    meta.append(host, action);
    const closeBtn = node("button", "icon-btn close", "×");

    top.append(agentIconEl, meta, closeBtn);

    const pausedBanner = node("div", "paused-banner");

    const bottom = node("div", "bottom");
    const navGroup = node("div", "group");
    const prevBtn = node("button", "icon-btn prev", "◀");

    const count = node("span", "count");
    const nextBtn = node("button", "icon-btn next", "▶");

    const followBtn = node("button", "follow");

    navGroup.append(prevBtn, count, nextBtn, followBtn);

    const actGroup = node("div", "group");
    const gotoBtn = node("button", "goto");
    const takeBtn = node("button", "take");
    const stopBtn = node("button", "stop", L("Stop", "Durdur"));
    actGroup.append(gotoBtn, takeBtn, stopBtn);

    bottom.append(navGroup, actGroup);
    overlay.append(top, pausedBanner, bottom);

    const resizeHandle = node("div", "resize");

    stage.append(canvas, badge, overlay, resizeHandle);
    el.append(stage);
    doc.documentElement.append(el);

    const localize = () => {
      el.setAttribute("aria-label", L("Agent pop-out view", "Ajan pop-out görünümü"));
      closeBtn.title = L("Close pop-out", "Pop-out'u kapat");
      pausedBanner.textContent = L("Agents stopped", "Ajanlar durduruldu");
      prevBtn.title = L("Previous agent tab", "Önceki ajan sekmesi");
      nextBtn.title = L("Next agent tab", "Sonraki ajan sekmesi");
      followBtn.textContent = L("Auto", "Oto");
      followBtn.title = L("Automatically follow active agent tab", "Aktif ajan sekmesini otomatik takip et");
      gotoBtn.textContent = L("Go to tab", "Sekmeye git");
      takeBtn.textContent = L("Take over", "Devral");
      resizeHandle.title = L("Drag to resize", "Boyutlandırmak için sürükle");
    };
    localize();
    const parts = {
      localize,
      win,
      el,
      stage,
      canvas,
      badgeText,
      agentIconEl,
      host,
      action,
      prevBtn,
      nextBtn,
      count,
      followBtn,
      gotoBtn,
      takeBtn,
      stopBtn,
      closeBtn,
      resizeHandle,
      drag: null,
      resize: null,
    };

    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.close();
    });
    gotoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = this.#resolvedEntry()?.browser;
      if (target) this.#actions.goTo?.(target);
    });
    takeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = this.#resolvedEntry()?.browser;
      if (target) this.#actions.takeOver?.(target);
    });
    stopBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (this.#actions.stopped?.()) this.#actions.resume?.();
      else this.#actions.stop?.();
    });
    followBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#follow = !this.#follow;
      if (this.#follow) this.#target = null;
      else {
        const entry = this.#resolvedEntry();
        if (entry) this.#target = new WeakRef(entry.browser);
      }
      this.refresh();
    });
    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#step(-1);
    });
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#step(1);
    });

    stage.addEventListener("dblclick", (e) => {
      if (e.target.closest?.("button") || e.target === resizeHandle) return;
      const target = this.#resolvedEntry()?.browser;
      if (target) this.#actions.goTo?.(target);
    });

    const onPointerDown = (e) => {
      if (e.button !== 0 || e.target.closest?.("button")) return;
      const bounds = this.#bounds(win);
      if (!bounds) return;
      if (e.target === resizeHandle) {
        e.preventDefault();
        parts.resize = { startX: e.clientX, visualWidth: el.offsetWidth, saved: { ...this.#geometry } };
        el.toggleAttribute("resizing", true);
      } else {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        parts.drag = {
          startX: e.clientX,
          startY: e.clientY,
          right: bounds.right - rect.right,
          bottom: bounds.bottom - rect.bottom,
          saved: { ...this.#geometry },
        };
        el.toggleAttribute("dragging", true);
      }
    };

    const onPointerMove = (e) => {
      if (!parts.drag && !parts.resize) return;
      const bounds = this.#bounds(win);
      if (!bounds) return;
      if (parts.resize) {
        const aspect = parts.canvas.width && parts.canvas.height ? parts.canvas.height / parts.canvas.width : 10 / 16;
        const clampedAspect = Math.max(0.45, Math.min(0.85, aspect));
        // why: A card may shrink the visible pop-out. Only horizontal movement changes its aspect-locked size.
        const { startX, visualWidth, saved } = parts.resize;
        const dx = Math.round(e.clientX - startX);
        const width = dx === 0 ? saved.width : Math.max(MIN_WIDTH, visualWidth);
        const room = Math.min(
          MAX_WIDTH - width,
          bounds.width - MARGIN * 2 - width,
          (bounds.height - MARGIN * 2) / clampedAspect - width,
          saved.right - MARGIN,
          (saved.bottom - MARGIN) / clampedAspect,
        );
        const delta = Math.max(MIN_WIDTH - width, Math.min(Math.max(0, room), dx));
        this.#geometry.width = width + delta;
        this.#geometry.right = saved.right - delta;
        this.#geometry.bottom = saved.bottom - Math.round(delta * clampedAspect);
        this.#place(win, parts);
      } else if (parts.drag) {
        const { startX, startY, right, bottom, saved } = parts.drag;
        // why: Dragging against a card or returning to the starting point must not save the card's offset.
        const moved = (start, original, delta, limit) =>
          !delta || (start > original && delta > 0)
            ? original
            : Math.max(MARGIN, Math.min(limit - MARGIN, start - delta));
        this.#geometry.right = moved(right, saved.right, e.clientX - startX, bounds.width - el.offsetWidth);
        this.#geometry.bottom = moved(bottom, saved.bottom, e.clientY - startY, bounds.height - el.offsetHeight);
        this.#place(win, parts);
      }
    };

    const onPointerUp = () => {
      if (!parts.drag && !parts.resize) return;
      parts.drag = null;
      parts.resize = null;
      el.toggleAttribute("dragging", false);
      el.toggleAttribute("resizing", false);
      for (const [otherWin, otherParts] of this.#windows) this.#place(otherWin, otherParts);
    };

    const onResize = () => this.#place(win, parts);
    const onTabSelect = () => this.refresh();
    const onUnload = () => this.detach(win);
    stage.addEventListener("mousedown", onPointerDown);
    win.addEventListener("mousemove", onPointerMove);
    win.addEventListener("mouseup", onPointerUp);
    win.addEventListener("resize", onResize);
    win.addEventListener("unload", onUnload, { once: true });
    win.gBrowser?.tabContainer?.addEventListener("TabSelect", onTabSelect);

    parts.cleanup = () => {
      stage.removeEventListener("mousedown", onPointerDown);
      win.removeEventListener("mousemove", onPointerMove);
      win.removeEventListener("mouseup", onPointerUp);
      win.removeEventListener("resize", onResize);
      win.removeEventListener("unload", onUnload);
      win.gBrowser?.tabContainer?.removeEventListener("TabSelect", onTabSelect);
      el.remove();
      try {
        win.windowUtils.removeSheet(this.#sheet, win.windowUtils.AUTHOR_SHEET);
      } catch {}
    };

    this.#windows.set(win, parts);
    this.#renderWindow(win, parts, this.#eligibleEntries(), this.#resolvedEntry());
  }

  localize() {
    for (const parts of this.#windows.values()) parts.localize();
  }

  detach(win) {
    const parts = this.#windows.get(win);
    if (!parts) return;
    this.#windows.delete(win);
    try {
      parts.cleanup();
    } catch {}
  }

  open(browser = null, { follow } = {}) {
    if (browser) {
      if (!this.#isWatchable(browser)) return false;
      this.#target = new WeakRef(browser);
      this.#follow = follow ?? false;
    } else {
      this.#target = null;
      this.#follow = follow ?? true;
    }
    this.#open = true;
    this.refresh();
    this.#scheduleCapture(0);
    return true;
  }

  toggle(browser = null) {
    if (browser && this.watching(browser)) {
      this.close();
      return false;
    }
    return this.open(browser);
  }

  close() {
    this.#open = false;
    this.#target = null;
    this.#clearTimeout(this.#timer);
    this.#timer = null;
    for (const parts of this.#windows.values()) parts.el.hidden = true;
  }

  release(browser) {
    if (!this.#open) return;
    if (this.#target?.deref() === browser) this.#target = null;
    this.refresh();
  }

  refresh() {
    if (!this.#open) return;
    const entries = this.#eligibleEntries();
    const current = this.#resolvedEntry(entries);
    if (!current) {
      this.close();
      return;
    }
    for (const [win, parts] of this.#windows) this.#renderWindow(win, parts, entries, current);
    if (!this.#timer && !this.#capturing) this.#scheduleCapture(0);
  }

  destroy() {
    this.close();
    for (const win of [...this.#windows.keys()]) this.detach(win);
  }

  #isWatchable(browser) {
    if (!browser) return false;
    if (this.#actions.isAgentTab && !this.#actions.isAgentTab(browser)) return false;
    if (this.#actions.takeover?.(browser)?.taken) return false;
    return true;
  }

  #eligibleEntries() {
    return (this.#actions.agentBrowsers?.() ?? []).filter((entry) => this.#isWatchable(entry.browser));
  }

  #resolvedEntry(entries = this.#eligibleEntries()) {
    if (!entries.length) return null;
    const pinned = this.#target?.deref();
    if (!this.#follow) {
      if (!pinned) return null;
      return entries.find((entry) => entry.browser === pinned) ?? null;
    }
    const active = entries.find((entry) => entry.active);
    if (active) {
      this.#target = new WeakRef(active.browser);
      return active;
    }
    if (pinned) {
      const same = entries.find((entry) => entry.browser === pinned);
      if (same) return same;
    }
    this.#target = new WeakRef(entries[0].browser);
    return entries[0];
  }

  #step(delta) {
    const entries = this.#eligibleEntries();
    if (entries.length < 2) return;
    const current = this.#resolvedEntry(entries);
    const index = Math.max(0, entries.indexOf(current));
    const next = entries[(index + delta + entries.length) % entries.length];
    this.#follow = false;
    this.#target = new WeakRef(next.browser);
    this.refresh();
    this.#scheduleCapture(0);
  }

  #renderWindow(win, parts, entries, current) {
    const L = this.#actions.L ?? ((en) => en);
    const { el, agentIconEl, host, action, badgeText, prevBtn, nextBtn, count, followBtn, takeBtn, stopBtn } = parts;
    if (!this.#open || !current) {
      el.hidden = true;
      return;
    }
    // why: Hide the floating view on the tab it mirrors so it never duplicates the full page.
    if (win.gBrowser?.selectedBrowser === current.browser) {
      el.hidden = true;
      return;
    }
    const theme = agentTheme(current.agent);
    applyTheme(el, theme);
    const stopped = !!this.#actions.stopped?.();
    el.toggleAttribute("paused", stopped);
    agentIconEl.style.backgroundImage = `url("${agentIcon(theme)}")`;
    agentIconEl.title = theme.name;
    const labelHost = current.host || current.title || L("Agent tab", "Ajan sekmesi");
    const labelAction = current.action || L("Idle", "Hazır");
    host.textContent = labelHost;
    action.textContent = `${theme.name} · ${labelAction}`;
    badgeText.textContent = `${theme.name} · ${labelHost}`;

    const index = Math.max(0, entries.indexOf(current));
    const multi = entries.length > 1;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
    count.hidden = !multi;
    if (multi) count.textContent = `${index + 1}/${entries.length}`;
    followBtn.hidden = !multi;
    followBtn.toggleAttribute("on", this.#follow);

    const canTake = !!this.#actions.takeover?.(current.browser);
    takeBtn.hidden = !canTake || stopped;
    stopBtn.textContent = stopped ? L("Resume", "Devam et") : L("Stop", "Durdur");
    el.hidden = false;
    this.#place(win, parts);
  }

  #bounds(win) {
    const panels = win.gBrowser?.tabpanels;
    if (!panels) return null;
    const r = panels.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  }

  #place(win, parts) {
    const bounds = this.#bounds(win);
    if (!bounds) return;
    const aspect = parts.canvas.width && parts.canvas.height ? parts.canvas.height / parts.canvas.width : 10 / 16;
    const ratio = Math.max(0.45, Math.min(0.85, aspect));
    let width = Math.min(MAX_WIDTH, bounds.width - MARGIN * 2, Math.max(MIN_WIDTH, this.#geometry.width));
    let right = MARGIN;
    let bottom = MARGIN;
    const island = win.document.getElementById("geckobridge-island");
    const layout = island && !island.hidden && island.getAttribute("data-geckobridge-layout");
    if (layout === "corner" || layout === "sidebar") {
      // why: Offsets exclude the slide-in animation. Reserve space without changing the saved drag position.
      const above = bounds.bottom - island.offsetTop + 10;
      const beside = bounds.right - island.offsetLeft + 12;
      if (layout === "corner" && above + Math.round(width * ratio) + MARGIN <= bounds.height) bottom = above;
      else {
        right = beside;
        width = Math.min(width, bounds.width - right - MARGIN);
      }
    }
    const height = Math.min(Math.round(width * ratio), bounds.height - MARGIN * 2);
    parts.el.style.visibility = height > 0 ? "" : "hidden";
    if (height <= 0) return;
    parts.el.style.width = `${width}px`;
    parts.stage.style.height = `${height}px`;
    right = Math.max(right, Math.min(bounds.width - width - MARGIN, this.#geometry.right));
    bottom = Math.max(bottom, Math.min(bounds.height - height - MARGIN, this.#geometry.bottom));
    parts.el.style.left = `${Math.round(bounds.right - width - right)}px`;
    parts.el.style.top = `${Math.round(bounds.bottom - height - bottom)}px`;
  }

  #scheduleCapture(delay) {
    this.#clearTimeout(this.#timer);
    if (!this.#open) return;
    this.#timer = this.#setTimeout(() => {
      this.#timer = null;
      void this.#captureTick();
    }, delay);
  }

  async #captureTick() {
    if (!this.#open || this.#capturing) return;
    this.#capturing = true;
    let active = false;
    try {
      const entries = this.#eligibleEntries();
      const current = this.#resolvedEntry(entries);
      if (!current) {
        this.close();
        return;
      }
      active = !!current.active;
      const visibleParts = [...this.#windows.entries()]
        .filter(([win, parts]) => !parts.el.hidden && win.gBrowser?.selectedBrowser !== current.browser)
        .map(([, parts]) => parts);
      const wg = current.browser.browsingContext?.currentWindowGlobal;
      if (wg && visibleParts.length && !this.#actions.stopped?.()) {
        const rectWidth = current.browser.getBoundingClientRect?.().width || 1;
        const dpr = current.browser.ownerDocument?.defaultView?.devicePixelRatio || 1;
        const scale = Math.min(2, Math.max(0.1, (this.#geometry.width * dpr) / rectWidth));
        const bitmap = await wg.drawSnapshot(null, scale, "white");
        try {
          // why: Re-check privacy and ownership after awaiting the async snapshot.
          if (this.#open && this.#resolvedEntry()?.browser === current.browser && !this.#actions.stopped?.()) {
            for (const parts of visibleParts) {
              const resized = parts.canvas.width !== bitmap.width || parts.canvas.height !== bitmap.height;
              parts.canvas.width = bitmap.width;
              parts.canvas.height = bitmap.height;
              parts.canvas.getContext("2d").drawImage(bitmap, 0, 0);
              if (resized) this.#place(parts.win, parts);
            }
          }
        } finally {
          bitmap.close();
        }
      }
    } catch {
      // why: Background navigations or closed frames can transiently fail drawSnapshot; retry on the next tick.
    } finally {
      this.#capturing = false;
      if (this.#open) this.#scheduleCapture(active ? ACTIVE_MS : IDLE_MS);
    }
  }
}
