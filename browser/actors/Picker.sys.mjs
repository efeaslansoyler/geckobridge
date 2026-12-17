// why: Suppress activation during picking while keeping hover menus usable and outlines visible through note composition.

const MAX_PICK_HTML = 1500;
const MAX_PICK_TEXT = 300;
const MAX_PICKS = 8;
const DRAG_THRESHOLD = 6;
const MIN_REGION = 8;
const MAX_REGION_ELEMENTS = 8;
const WARN_DURATION = 2500;
const SKIP_TAGS = new Set(["script", "style", "noscript", "template", "geckobridge-pick"]);
const PICK_COLORS = [
  { hex: "#f97316", rgb: "249, 115, 22", fg: "#fff" },
  { hex: "#38bdf8", rgb: "56, 189, 248", fg: "#0b1120" },
  { hex: "#34d399", rgb: "52, 211, 153", fg: "#052e16" },
  { hex: "#facc15", rgb: "250, 204, 21", fg: "#1c1917" },
  { hex: "#c084fc", rgb: "192, 132, 252", fg: "#1e1033" },
  { hex: "#fb7185", rgb: "251, 113, 133", fg: "#fff" },
  { hex: "#2dd4bf", rgb: "45, 212, 191", fg: "#042f2e" },
  { hex: "#a3e635", rgb: "163, 230, 53", fg: "#1a2e05" },
];

const PICK_CSS = `
  .box {
    position: fixed; box-sizing: border-box; pointer-events: none;
    border: 2px solid var(--geckobridge-agent-accent, #d97757); border-radius: 4px;
    background: rgba(var(--geckobridge-agent-rgb, 217, 119, 87), 0.12);
    transition: left 0.06s, top 0.06s, width 0.06s, height 0.06s;
  }
  .box.picked {
    border-width: 3px;
    border-color: var(--pick-color, var(--geckobridge-agent-accent, #d97757));
    box-shadow: 0 0 0 3px rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.25), 0 0 18px rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.48);
    background: rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.08);
  }
  .box.picked[data-active] {
    box-shadow: 0 0 0 4px rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.44), 0 0 26px rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.72);
  }
  .box.region {
    border-style: dashed;
    background: rgba(var(--pick-rgb, var(--geckobridge-agent-rgb, 217, 119, 87)), 0.14);
  }
  .box.region-draft {
    border: 2px dashed var(--geckobridge-agent-accent, #d97757);
    background: rgba(var(--geckobridge-agent-rgb, 217, 119, 87), 0.16);
    transition: none;
  }
  .label {
    position: fixed; pointer-events: none;
    padding: 2px 7px; border-radius: 999px;
    background: var(--geckobridge-agent-accent, #d97757); color: var(--geckobridge-agent-foreground, #fff);
    font: 600 11px/1.4 system-ui, sans-serif; white-space: nowrap;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  }
  .label[data-picked] {
    background: var(--pick-color, var(--geckobridge-agent-accent, #d97757));
    color: var(--pick-fg, var(--geckobridge-agent-foreground, #fff));
  }
  .label span { font-weight: 400; opacity: 0.85; }
  .hint {
    position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%);
    display: flex; align-items: center; gap: 10px; max-width: calc(100vw - 24px); box-sizing: border-box;
    padding: 5px 12px; border-radius: 8px; pointer-events: none;
    background: rgba(20, 20, 20, 0.88); color: #fff;
    font: 12px/1.4 system-ui, sans-serif; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  }
  .hint .count { font-weight: 600; white-space: nowrap; color: var(--geckobridge-agent-accent, #d97757); }
  .hint .crumb {
    max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    opacity: 0.78; font-family: ui-monospace, monospace; font-size: 11px;
  }
  .hint .warn {
    font-weight: 600; color: #fff; background: #dc2626;
    padding: 1px 8px; border-radius: 999px; white-space: nowrap;
  }
`;

const MOUSE = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick", "dblclick", "contextmenu"];
const KEYS = ["keydown", "keypress", "keyup"];
const CAPTURE = { capture: true };

function isNavigable(el) {
  if (!el || el.nodeType !== 1 || !el.isConnected) return false;
  if (SKIP_TAGS.has(String(el.localName ?? "").toLowerCase())) return false;
  return true;
}

function hasBox(el) {
  try {
    const r = el.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  } catch {
    return true;
  }
}

function firstChildElement(el) {
  const kids = [...(el?.children ?? [])].filter(isNavigable);
  if (!kids.length) return null;
  return kids.find(hasBox) ?? kids[0];
}

function siblingElement(el, delta) {
  const parent = el?.parentElement;
  if (!parent) return null;
  const kids = [...(parent.children ?? [])].filter(isNavigable);
  const index = kids.indexOf(el);
  if (index < 0) return null;
  for (let i = index + delta; i >= 0 && i < kids.length; i += delta) {
    if (hasBox(kids[i])) return kids[i];
  }
  const fallback = kids[index + delta];
  return fallback ?? null;
}

export class Picker {
  #pending = null;
  #overlay = null;
  #nextId = 1;

  constructor(env) {
    this.env = env;
  }

  start({ fromContext = false, continuous = false } = {}) {
    this.cancel();
    this.end();
    const { L } = this.env;
    const { elementLabel } = this.env.reader;
    const doc = this.env.document();
    const win = this.env.window();
    const mac = this.env.mac();
    const mod = mac ? "Cmd" : "Ctrl";
    const overlay = this.#overlayElement({
      keys: continuous
        ? L(
            `Click: add/remove · Drag or R: region · ↑/↓/←/→: tree · Backspace: undo · Enter: note · Esc: cancel`,
            `Tık: ekle/çıkar · Sürükle veya R: alan · ↑/↓/←/→: ağaç · Backspace: geri al · Enter: not · Esc: iptal`,
          )
        : L(
            `Click: pick · ${mod}-click: add/remove · Drag or R: region · ↑/↓/←/→: tree · Backspace: undo · Enter: done · Esc: cancel`,
            `Tık: seç · ${mod}+tık: ekle/çıkar · Sürükle veya R: alan · ↑/↓/←/→: ağaç · Backspace: geri al · Enter: bitir · Esc: iptal`,
          ),
      count: (n) => L(`${n}/${MAX_PICKS} selected`, `${n}/${MAX_PICKS} seçili`),
    });

    let current = null;
    let hovered = null;
    let trail = [];
    let activePick = -1;
    let regionMode = false;
    let drag = null;
    let suppressClick = false;
    const selected = [];

    const breadcrumb = (el) => {
      const parts = [];
      for (let node = el; node && node !== doc.documentElement && parts.length < 4; node = node.parentElement) {
        parts.unshift(elementLabel(node));
      }
      return parts.join(" > ");
    };

    const nextColor = () => {
      const used = new Set(selected.map((item) => item.color.hex));
      return PICK_COLORS.find((color) => !used.has(color.hex)) ?? PICK_COLORS[selected.length % PICK_COLORS.length];
    };

    const summarize = () =>
      selected.map((item) =>
        item.kind === "region"
          ? {
              id: item.id,
              kind: "region",
              label: L(
                `Region ${Math.round(item.rect.width)}×${Math.round(item.rect.height)}`,
                `Alan ${Math.round(item.rect.width)}×${Math.round(item.rect.height)}`,
              ),
              breadcrumb: `${Math.round(item.rect.width)}×${Math.round(item.rect.height)}`,
              color: item.color.hex,
              fg: item.color.fg,
            }
          : {
              id: item.id,
              kind: "element",
              label: elementLabel(item.el),
              breadcrumb: breadcrumb(item.el),
              color: item.color.hex,
              fg: item.color.fg,
            },
      );

    const notify = (extra = {}) => {
      if (!continuous) return;
      this.env.onPickUpdate?.({ items: summarize(), activeIndex: activePick, regionMode, ...extra });
    };

    const syncOverlay = () => {
      overlay.select(selected, activePick);
      const focusEl = activePick >= 0 && selected[activePick]?.kind === "element" ? selected[activePick].el : current;
      overlay.setCrumb(
        focusEl ? breadcrumb(focusEl) : regionMode ? L("Region mode: drag to select", "Alan modu: sürükleyip seç") : "",
      );
    };

    const show = (el) => {
      current = el;
      overlay.track(el, el ? breadcrumb(el) : "");
      syncOverlay();
    };

    const findElementIndex = (el) => selected.findIndex((item) => item.kind === "element" && item.el === el);

    const addElement = (el) => {
      if (!el?.isConnected) return false;
      const existing = findElementIndex(el);
      if (existing >= 0) {
        activePick = existing;
        trail = [];
        syncOverlay();
        notify();
        return true;
      }
      if (selected.length === MAX_PICKS) {
        overlay.notice(L(`Limit: 8 items — click one to remove`, `En fazla 8 öğe — çıkarmak için birine tıkla`));
        return false;
      }
      selected.push({ id: this.#nextId++, kind: "element", el, color: nextColor() });
      activePick = selected.length - 1;
      trail = [];
      syncOverlay();
      notify();
      return true;
    };

    const addRegion = (rect) => {
      if (rect.width < MIN_REGION || rect.height < MIN_REGION) return false;
      if (selected.length === MAX_PICKS) {
        overlay.notice(L(`Limit: 8 items — click one to remove`, `En fazla 8 öğe — çıkarmak için birine tıkla`));
        return false;
      }
      selected.push({
        id: this.#nextId++,
        kind: "region",
        rect,
        docX: rect.x + win.scrollX,
        docY: rect.y + win.scrollY,
        color: nextColor(),
      });
      activePick = selected.length - 1;
      trail = [];
      syncOverlay();
      notify();
      return true;
    };

    const removeAt = (index) => {
      if (index < 0 || index >= selected.length) return false;
      selected.splice(index, 1);
      if (activePick >= selected.length) activePick = selected.length - 1;
      else if (activePick > index) activePick--;
      trail = [];
      syncOverlay();
      notify();
      return true;
    };

    const toggleElement = (el) => {
      const index = findElementIndex(el);
      if (index < 0) return addElement(el);
      removeAt(index);
      return true;
    };

    const stepTarget = (el, direction) => {
      if (!el?.isConnected) return null;
      if (direction === "up") {
        if (!el.parentElement || el.parentElement === doc.documentElement) return null;
        trail.push(el);
        return el.parentElement;
      }
      if (direction === "down") {
        if (trail.length) {
          const back = trail.pop();
          if (back?.isConnected) return back;
        }
        return firstChildElement(el);
      }
      if (direction === "left") {
        const prev = siblingElement(el, -1);
        if (prev) trail = [];
        return prev;
      }
      if (direction === "right") {
        const next = siblingElement(el, 1);
        if (next) trail = [];
        return next;
      }
      return null;
    };

    const applyTreeStep = (direction, explicitIndex = null) => {
      const idx = explicitIndex ?? (continuous && activePick >= 0 ? activePick : -1);
      if (idx >= 0 && selected[idx]?.kind === "element") {
        const next = stepTarget(selected[idx].el, direction);
        if (!next) return false;
        const dup = findElementIndex(next);
        if (dup >= 0 && dup !== idx) return false;
        selected[idx].el = next;
        current = next;
        overlay.track(next, breadcrumb(next));
        syncOverlay();
        notify();
        return true;
      }
      const next = stepTarget(current, direction);
      if (!next) return false;
      show(next);
      return true;
    };

    const buildSnapshot = () => {
      if (!selected.length) return { cancelled: true };
      const items = selected.map((item) => {
        if (item.kind === "region") return this.#regionInfo(item);
        if (!item.el.isConnected) throw new Error("A selected element disappeared. Select the elements again.");
        return this.#info(item.el);
      });
      return items.length === 1 ? items[0] : { items };
    };

    if (fromContext) {
      const el = this.env.contextTarget();
      if (el?.isConnected) show((hovered = el));
    }

    const cleanupListeners = () => {
      try {
        win.removeEventListener("mousemove", onMove, CAPTURE);
        for (const type of MOUSE) win.removeEventListener(type, onMouse, CAPTURE);
        for (const type of KEYS) win.removeEventListener(type, onKey, CAPTURE);
      } catch {}
    };

    const onMove = (event) => {
      if (!event.isTrusted) return;
      if (drag) {
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.active && (regionMode || Math.hypot(dx, dy) >= DRAG_THRESHOLD)) {
          drag.active = true;
          overlay.hideHover();
        }
        if (drag.active) {
          drag.rect = {
            x: Math.min(drag.startX, event.clientX),
            y: Math.min(drag.startY, event.clientY),
            width: Math.abs(dx),
            height: Math.abs(dy),
          };
          overlay.draftRegion(drag.rect);
        }
        return;
      }
      if (regionMode) {
        overlay.hideHover();
        return;
      }
      const el = doc.elementFromPoint(event.clientX, event.clientY);
      if (!el || el === hovered) return;
      hovered = el;
      if (continuous) activePick = -1;
      trail = [];
      show(el);
    };

    const onMouse = (event) => {
      if (!event.isTrusted) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === "mousedown" && event.button === 0) {
        drag = { startX: event.clientX, startY: event.clientY, active: regionMode, rect: null };
        if (regionMode) overlay.draftRegion({ x: event.clientX, y: event.clientY, width: 0, height: 0 });
      } else if (event.type === "mouseup" && event.button === 0 && drag) {
        const finished = drag;
        drag = null;
        overlay.draftRegion(null);
        if (finished.active) {
          suppressClick = true;
          if (finished.rect && addRegion(finished.rect)) {
            regionMode = false;
            overlay.setRegionMode(false);
            if (!continuous && !event.shiftKey && !(mac ? event.metaKey : event.ctrlKey)) finish(selected);
          }
        }
      } else if (event.type === "click" && event.button === 0) {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        if (!current) return;
        if (continuous) {
          toggleElement(current);
        } else if (event.shiftKey || (mac ? event.metaKey : event.ctrlKey)) {
          toggleElement(current);
        } else if (addElement(current)) {
          finish(selected);
        }
      } else if (event.type === "contextmenu") {
        finish(null);
      }
    };

    const onKey = (event) => {
      if (!event.isTrusted) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type !== "keydown") return;
      if (event.key === "Escape") {
        if (regionMode) {
          regionMode = false;
          drag = null;
          overlay.draftRegion(null);
          overlay.setRegionMode(false);
          syncOverlay();
          notify();
        } else {
          finish(null);
        }
      } else if (event.key === "r" || event.key === "R") {
        regionMode = !regionMode;
        overlay.setRegionMode(regionMode);
        if (regionMode) overlay.hideHover();
        syncOverlay();
        notify();
      } else if (event.key === "Enter" && (selected.length || current)) {
        if (continuous) {
          if (!selected.length && current) addElement(current);
          if (selected.length) notify({ focusNote: true });
        } else {
          if (!selected.length) addElement(current);
          finish(selected);
        }
      } else if (event.key === "Backspace" && selected.length) {
        removeAt(selected.length - 1);
      } else if (event.key === "ArrowUp") {
        applyTreeStep("up");
      } else if (event.key === "ArrowDown") {
        applyTreeStep("down");
      } else if (event.key === "ArrowLeft") {
        applyTreeStep("left");
      } else if (event.key === "ArrowRight") {
        applyTreeStep("right");
      }
    };

    win.addEventListener("mousemove", onMove, CAPTURE);
    for (const type of MOUSE) win.addEventListener(type, onMouse, CAPTURE);
    for (const type of KEYS) win.addEventListener(type, onKey, CAPTURE);

    let resolveStart;
    const promise = new Promise((resolve) => {
      resolveStart = resolve;
    });

    const finish = (elements) => {
      if (this.#pending?.finish !== finish) return;
      this.#pending = null;
      cleanupListeners();
      if (!elements?.length) {
        this.end();
        notify({ cancelled: true });
        resolveStart({ cancelled: true });
        return;
      }
      overlay.freeze();
      try {
        resolveStart(buildSnapshot());
      } catch (e) {
        this.end();
        resolveStart({ error: String(e?.message ?? e) });
      }
    };

    this.#pending = {
      continuous,
      finish,
      removeAt,
      step: (index, direction) => applyTreeStep(direction, index),
      snapshot: () => {
        if (!selected.length) return { cancelled: true };
        cleanupListeners();
        this.#pending = null;
        overlay.freeze();
        try {
          return buildSnapshot();
        } catch (e) {
          this.end();
          return { error: String(e?.message ?? e) };
        }
      },
    };

    if (continuous) {
      return Promise.resolve({ started: true });
    }
    return promise;
  }

  snapshot() {
    return this.#pending?.snapshot() ?? { cancelled: true };
  }

  remove(index) {
    return this.#pending?.removeAt(index) ?? false;
  }

  step(index, direction) {
    return this.#pending?.step(index, direction) ?? false;
  }

  cancel() {
    this.#pending?.finish(null);
  }

  end() {
    this.#overlay?.remove();
    this.#overlay = null;
  }

  retheme() {
    if (this.#overlay?.host) this.env.applyTheme(this.#overlay.host, this.env.agent());
  }

  #overlayElement(hintText) {
    const { elementLabel } = this.env.reader;
    const { L } = this.env;
    const doc = this.env.document();
    const win = this.env.window();
    const host = doc.createElement("geckobridge-pick");
    host.setAttribute(
      "style",
      "all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; display: block !important;",
    );
    this.env.applyTheme(host, this.env.agent());
    const root = host.attachShadow({ mode: "closed" });
    const style = doc.createElement("style");
    style.textContent = PICK_CSS;
    const box = doc.createElement("div");
    box.className = "box";
    const label = doc.createElement("div");
    label.className = "label";
    const draftBox = doc.createElement("div");
    draftBox.className = "box region-draft";
    draftBox.hidden = true;
    const draftLabel = doc.createElement("div");
    draftLabel.className = "label";
    draftLabel.hidden = true;
    const hint = doc.createElement("div");
    hint.className = "hint";
    const keys = doc.createElement("span");
    keys.textContent = hintText.keys;
    const count = doc.createElement("span");
    count.className = "count";
    count.textContent = hintText.count(0);
    const crumb = doc.createElement("span");
    crumb.className = "crumb";
    crumb.hidden = true;
    const warn = doc.createElement("span");
    warn.className = "warn";
    warn.hidden = true;
    hint.append(keys, count, crumb, warn);
    root.append(style, box, label, draftBox, draftLabel, hint);
    doc.documentElement.append(host);

    let target = null;
    let selections = [];
    let frame = 0;
    let warnTimer = null;
    const clearWarn = () => {
      if (warnTimer !== null) {
        try {
          win.clearTimeout?.(warnTimer);
        } catch {}
        warnTimer = null;
      }
      warn.hidden = true;
    };
    const place = () => {
      if (target?.isConnected) {
        const r = target.getBoundingClientRect();
        box.hidden = false;
        Object.assign(box.style, {
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
        });
        const top = r.top >= 24 ? r.top - 22 : Math.max(r.top, 0) + 4;
        label.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - label.offsetWidth - 4))}px`;
        label.style.top = `${Math.min(top, win.innerHeight - 22)}px`;
        label.hidden = false;
      }
      for (const entry of selections) {
        const { item, box: selectedBox, label: selectedLabel } = entry;
        if (item.kind === "region") {
          const left = item.docX - win.scrollX;
          const top = item.docY - win.scrollY;
          Object.assign(selectedBox.style, {
            left: `${left}px`,
            top: `${top}px`,
            width: `${item.rect.width}px`,
            height: `${item.rect.height}px`,
          });
          selectedLabel.style.left = `${Math.max(4, Math.min(left, win.innerWidth - selectedLabel.offsetWidth - 4))}px`;
          selectedLabel.style.top = `${Math.max(0, Math.min(top - 22, win.innerHeight - 22))}px`;
          continue;
        }
        const el = item.el;
        selectedBox.hidden = selectedLabel.hidden = !el.isConnected;
        if (!el.isConnected) continue;
        const r = el.getBoundingClientRect();
        Object.assign(selectedBox.style, {
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
        });
        selectedLabel.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - selectedLabel.offsetWidth - 4))}px`;
        selectedLabel.style.top = `${Math.max(0, Math.min(r.top - 22, win.innerHeight - 22))}px`;
      }
      frame = win.requestAnimationFrame(place);
    };
    box.hidden = true;
    label.hidden = true;
    place();

    const overlay = {
      host,
      track: (el) => {
        target = el;
        const r = el.getBoundingClientRect();
        const size = doc.createElement("span");
        size.textContent = ` ${Math.round(r.width)}×${Math.round(r.height)}`;
        label.textContent = elementLabel(el);
        label.append(size);
      },
      hideHover: () => {
        target = null;
        box.hidden = label.hidden = true;
      },
      setCrumb: (text) => {
        crumb.textContent = text;
        crumb.hidden = !text;
      },
      setRegionMode: (on) => {
        doc.documentElement.style.cursor = on ? "crosshair" : "";
      },
      draftRegion: (rect) => {
        if (!rect) {
          draftBox.hidden = draftLabel.hidden = true;
          return;
        }
        draftBox.hidden = draftLabel.hidden = false;
        Object.assign(draftBox.style, {
          left: `${rect.x}px`,
          top: `${rect.y}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
        });
        draftLabel.textContent = L(
          `Region ${Math.round(rect.width)}×${Math.round(rect.height)}`,
          `Alan ${Math.round(rect.width)}×${Math.round(rect.height)}`,
        );
        draftLabel.style.left = `${Math.max(4, Math.min(rect.x, win.innerWidth - draftLabel.offsetWidth - 4))}px`;
        draftLabel.style.top = `${Math.max(0, Math.min(rect.y - 22, win.innerHeight - 22))}px`;
      },
      notice: (message) => {
        clearWarn();
        warn.textContent = message;
        warn.hidden = false;
        if (typeof win.setTimeout === "function") {
          warnTimer = win.setTimeout(() => {
            warnTimer = null;
            warn.hidden = true;
          }, WARN_DURATION);
        }
      },
      select: (items, activeIndex = -1) => {
        for (const entry of selections) {
          entry.box.remove();
          entry.label.remove();
        }
        selections = items.map((item, index) => {
          const selectedBox = doc.createElement("div");
          const selectedLabel = doc.createElement("div");
          selectedBox.className = item.kind === "region" ? "box picked region" : "box picked";
          if (index === activeIndex) selectedBox.setAttribute("data-active", "true");
          if (item.color) {
            selectedBox.style.setProperty("--pick-color", item.color.hex);
            selectedBox.style.setProperty("--pick-rgb", item.color.rgb);
            selectedLabel.style.setProperty("--pick-color", item.color.hex);
            selectedLabel.style.setProperty("--pick-fg", item.color.fg);
          }
          selectedLabel.className = "label";
          selectedLabel.setAttribute("data-picked", "true");
          selectedLabel.textContent =
            item.kind === "region"
              ? `${index + 1}. ${L("Region", "Alan")} ${Math.round(item.rect.width)}×${Math.round(item.rect.height)}`
              : `${index + 1}. ${elementLabel(item.el)}`;
          root.append(selectedBox, selectedLabel);
          return { item, box: selectedBox, label: selectedLabel };
        });
        count.textContent = hintText.count(items.length);
      },
      freeze: () => {
        target = null;
        clearWarn();
        doc.documentElement.style.cursor = "";
        box.hidden = label.hidden = draftBox.hidden = draftLabel.hidden = hint.hidden = true;
      },
      remove: () => {
        clearWarn();
        try {
          doc.documentElement.style.cursor = "";
          win.cancelAnimationFrame(frame);
        } catch {}
        host.remove();
      },
    };
    this.#overlay = overlay;
    return overlay;
  }

  #regionInfo(region) {
    const { elementLabel, roleOf, accessibleName, clean, truncate } = this.env.reader;
    const { cssPath, componentChain, sourceHints, cssHints } = this.env.info;
    const doc = this.env.document();
    const win = this.env.window();
    const rect = {
      x: region.docX - win.scrollX,
      y: region.docY - win.scrollY,
      width: region.rect.width,
      height: region.rect.height,
    };
    const found = [];
    const seen = new Set();
    const probe = (x, y) => {
      const list = doc.elementsFromPoint ? doc.elementsFromPoint(x, y) : [doc.elementFromPoint(x, y)].filter(Boolean);
      for (const el of list) {
        if (!isNavigable(el) || el === doc.documentElement || el === doc.body || seen.has(el)) continue;
        seen.add(el);
        found.push(el);
        if (found.length >= MAX_REGION_ELEMENTS) return true;
      }
      return false;
    };
    const steps = 5;
    for (let gy = 0; gy < steps && found.length < MAX_REGION_ELEMENTS; gy++) {
      for (let gx = 0; gx < steps && found.length < MAX_REGION_ELEMENTS; gx++) {
        const x = rect.x + ((gx + 0.5) / steps) * rect.width;
        const y = rect.y + ((gy + 0.5) / steps) * rect.height;
        if (x < 0 || y < 0 || x > win.innerWidth || y > win.innerHeight) continue;
        if (probe(x, y)) break;
      }
    }
    const primary = found[0] ?? null;
    const hints = primary ? sourceHints(primary, this.env.unwrap, win) : undefined;
    const css = primary ? cssHints(primary, this.env.inspector()) : undefined;
    const elements = found.map((el) => ({
      label: elementLabel(el),
      selector: cssPath(el, win),
      role: roleOf(el),
      name: accessibleName(el),
      text: truncate(clean(el.innerText ?? el.textContent), 120),
    }));
    return {
      kind: "region",
      url: doc.URL,
      title: doc.title,
      label: `Region ${Math.round(rect.width)}×${Math.round(rect.height)}`,
      selector: primary ? cssPath(primary, win) : "(region)",
      rect,
      viewport: {
        width: win.innerWidth,
        height: win.innerHeight,
        scrollX: win.scrollX,
        scrollY: win.scrollY,
        dpr: win.devicePixelRatio,
      },
      styles: {},
      elements,
      components: primary ? componentChain(primary, this.env.unwrap) : undefined,
      sourceHints: css ? { ...(hints ?? {}), css } : hints,
      html: primary ? truncate(primary.outerHTML, MAX_PICK_HTML) : "",
    };
  }

  // why: Bound the extracted context so even large pages produce a usable pick.
  #info(el) {
    const { elementLabel, roleOf, accessibleName, clean, truncate } = this.env.reader;
    const { cssPath, pickStyles, componentChain, sourceHints, cssHints } = this.env.info;
    const doc = this.env.document();
    const win = this.env.window();
    const r = el.getBoundingClientRect();
    const hints = sourceHints(el, this.env.unwrap, win);
    const css = cssHints(el, this.env.inspector());
    return {
      url: doc.URL,
      title: doc.title,
      label: elementLabel(el),
      selector: cssPath(el, win),
      role: roleOf(el),
      name: accessibleName(el),
      text: truncate(clean(el.innerText ?? el.textContent), MAX_PICK_TEXT),
      html: truncate(el.outerHTML, MAX_PICK_HTML),
      rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      viewport: {
        width: win.innerWidth,
        height: win.innerHeight,
        scrollX: win.scrollX,
        scrollY: win.scrollY,
        dpr: win.devicePixelRatio,
      },
      styles: pickStyles(el, win),
      components: componentChain(el, this.env.unwrap),
      sourceHints: css ? { ...hints, css } : hints,
    };
  }
}
