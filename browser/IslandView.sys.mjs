// why: Draws what Island computes; the state kept on parts (hover, folds, drafts in fields) belongs to one window.
const { applyTheme, agentIcon } = ChromeUtils.importESModule(
  new URL("./Agent.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);
const { renderReview } = ChromeUtils.importESModule(
  new URL("./RecordingReview.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);

const XHTML = "http://www.w3.org/1999/xhtml";

export function build(win, hooks) {
  const { L } = hooks;
  const node = (tag, cls, text) => {
    const n = win.document.createElementNS(XHTML, tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const el = node("div");
  el.hidden = true;
  const row = node("div", "row main");
  const recdot = node("span", "recdot");
  const spark = node("span", "spark");
  const info = node("span", "info");
  const favicon = node("img", "favicon");
  const host = node("span", "host");
  const text = node("span", "action");
  const hint = node("span", "hint");
  info.append(favicon, host, text, hint);
  const stop = node("button", "stop");
  // why: Keep recording controls reachable without expanding the island.
  const reviewFold = node("button", "review-fold", "▲");
  const recCancel = node("button", "rec-button");
  const recFinish = node("button", "rec-button primary");
  const cardPager = node("span", "pager");
  const cardPrev = node("button", "arr", "◀");
  const cardCount = node("span", "count");
  const cardNext = node("button", "arr", "▶");
  cardPager.append(cardPrev, cardCount, cardNext);
  const pickToggle = node("button", "pick-toggle");
  const pickCancel = node("button", "pick-cancel", "×");
  row.append(recdot, spark, info, cardPager, recCancel, recFinish, reviewFold, pickToggle, pickCancel, stop);

  const detail = node("div", "detail");
  const message = node("div", "message");
  const buttons = node("div", "buttons");
  const cancel = node("button", "cancel", L("Cancel", "Vazgeç"));
  const goto = node("button", "goto");
  const ok = node("button", "ok primary", L("OK", "Tamam"));
  buttons.append(cancel, goto, ok);
  const answerNote = node("textarea", "answer-note");
  answerNote.rows = 1;
  answerNote.maxLength = 2000;
  const choices = node("div", "choices");
  const footer = node("div", "card-footer");
  const cardMode = node("button", "mode");
  footer.append(cardMode, buttons);
  detail.append(message, choices, answerNote, footer);
  const fold = node("div", "fold");
  const clip = node("div", "clip");
  clip.append(detail);
  fold.append(clip);

  const workers = node("div", "row workers");
  const wIcon = node("span", "w-icon");
  const wInfo = node("span", "info");
  const wFavicon = node("img", "favicon");
  const wHost = node("span", "host");
  const wText = node("span", "action");
  wInfo.append(wFavicon, wHost, wText);
  const lock = node("span", "lock");
  const pager = node("span", "pager");
  const prev = node("button", "arr", "◀");
  const icons = node("span", "pager");
  const next = node("button", "arr", "▶");
  pager.append(prev, icons, next);
  const mode = node("button", "mode");
  const take = node("button", "take");
  const wStop = node("button", "stop");
  workers.append(wIcon, wInfo, lock, pager, mode, take, wStop);
  const backNote = node("div", "back-note");
  const backField = node("textarea", "back-field");
  backField.rows = 1;
  backField.maxLength = 2000;
  backNote.append(backField);
  const holdline = node("div", "holdline");
  const holdText = node("span");
  const removeHold = node("button");
  holdline.append(holdText, removeHold);

  const preview = node("div", "preview");
  const canvas = node("canvas");
  const popout = node("button", "popout");
  preview.append(canvas, popout);
  const timeline = node("div", "timeline");
  const tlHead = node("div", "tl-head");
  const tlToggle = node("button", "tl-toggle", L("▸ Recent steps", "▸ Son adımlar"));
  const tlHistory = node("button", "tl-history");
  tlHead.append(tlToggle, tlHistory);
  const tlList = node("div", "tl-list");
  timeline.append(tlHead, tlList);
  const bridge = node("div", "bridge-status");
  const status = node("span", "bridge-version");
  const reload = node("button", "bridge-reload");
  bridge.append(status, reload);
  bridge.hidden = true;

  const compose = node("div", "compose");
  const note = node("textarea");
  const composeFooter = node("div", "compose-footer");
  const target = node("select", "target");
  const discard = node("button");
  const send = node("button", "primary", L("Send", "Gönder"));
  composeFooter.append(target, discard, send);
  const elementNotes = node("div", "element-notes");
  const pickBar = node("div", "pick-bar");
  pickBar.hidden = true;
  compose.append(note, elementNotes, pickBar, composeFooter);
  const reviewHost = node("div", "review-host");
  el.append(row, fold, workers, backNote, holdline, reviewHost, compose, preview, timeline, bridge);

  const submit = () =>
    hooks.submit(
      note.value.trim(),
      parts.elementFields.map((field) => field.value.trim()),
    );
  const onNoteKey = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      hooks.cancelPick();
    }
  };
  const parts = {
    hooks,
    doc: win.document,
    node,
    el,
    row,
    spark,
    favicon,
    host,
    text,
    hint,
    stop,
    reviewFold,
    recCancel,
    recFinish,
    cardPager,
    cardPrev,
    cardCount,
    cardNext,
    pickToggle,
    pickCancel,
    message,
    buttons,
    cancel,
    goto,
    ok,
    answerNote,
    choices,
    footer,
    cardMode,
    workers,
    wIcon,
    wFavicon,
    wHost,
    wText,
    lock,
    pager,
    icons,
    mode,
    take,
    wStop,
    backField,
    holdline,
    holdText,
    removeHold,
    preview,
    canvas,
    popout,
    timeline,
    tlToggle,
    tlHistory,
    tlList,
    bridge,
    status,
    reload,
    note,
    target,
    discard,
    send,
    elementNotes,
    pickBar,
    reviewHost,
    onNoteKey,
    hovered: false,
    focused: false,
    folded: false,
    previewing: false,
    tlOpen: false,
    buttonsOnLine: false,
    elementFields: [],
    elementIds: [],
    openItemNotes: new Set(),
    choicesFor: undefined,
    noteFor: undefined,
    backFor: null,
    reviewView: null,
    reviewVersion: -1,
  };

  const onClick = (button, run) => button.addEventListener("click", run);
  const onInnerClick = (button, run) =>
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      run();
    });
  onClick(mode, () => hooks.toggleMode());
  onClick(cardMode, () => hooks.toggleMode());
  onClick(stop, () => hooks.toggleStop());
  onClick(wStop, () => hooks.toggleStop());
  onClick(info, () => hooks.openMain());
  onClick(goto, () => hooks.goToMain());
  onClick(wInfo, () => hooks.goToWorker());
  onClick(preview, () => hooks.goToPreview());
  // why: The preview around this button has its own click.
  onInnerClick(popout, () => hooks.popOut());
  onInnerClick(tlToggle, () => hooks.toggleTimeline());
  onInnerClick(tlHistory, () => hooks.openHistory());
  onInnerClick(reload, () => {
    hooks.reloadBridge();
    renderBridge(parts);
  });
  onClick(reviewFold, () => hooks.toggleFold());
  onClick(prev, () => hooks.stepWorker(-1));
  onClick(next, () => hooks.stepWorker(1));
  onClick(removeHold, () => hooks.releaseHold());
  onClick(take, () => hooks.toggleTake());
  onClick(cardPrev, () => hooks.stepCard(-1));
  onClick(cardNext, () => hooks.stepCard(1));
  onClick(cancel, () => hooks.answer("cancelled", answerNote.value.trim()));
  onClick(ok, () => hooks.answer("done", answerNote.value.trim()));
  onClick(recCancel, () => hooks.answerRecording("cancelled"));
  onClick(recFinish, () => hooks.answerRecording("done"));
  onClick(pickToggle, () => hooks.togglePickDrawer());
  onClick(pickCancel, () => hooks.cancelPick());
  onClick(discard, () => hooks.cancelPick());
  onClick(send, submit);
  note.addEventListener("keydown", onNoteKey);
  target.addEventListener("change", () => hooks.selectTarget(target.value));
  backField.addEventListener("input", () => hooks.draftBackNote(backField.value));
  backField.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    hooks.giveBack();
  });
  el.addEventListener("keydown", (event) => hooks.cardKey(event));
  el.addEventListener("focusin", (event) =>
    hooks.focus(event.target.localName === "textarea" || event.target.matches(":focus-visible")),
  );
  el.addEventListener("focusout", (event) => {
    if (!el.contains(event.relatedTarget)) hooks.focus(false);
  });
  el.addEventListener("mouseenter", () => {
    renderBridge(parts);
    hooks.hover(true);
  });
  el.addEventListener("mouseleave", () => hooks.hover(false));
  localize(parts);
  return parts;
}

export function localize(parts) {
  const { L } = parts.hooks;
  const { answerNote, backField, popout, tlHistory } = parts;
  parts.reviewFold.title = L("Fold or unfold", "Katla ya da aç");
  parts.recCancel.textContent = L("Cancel", "Vazgeç");
  parts.recFinish.textContent = L("Finish", "Bitir");
  parts.goto.textContent = L("Go to tab", "Sekmeye git");
  answerNote.placeholder = L("Note for the agent (optional)", "Ajana not (isteğe bağlı)");
  answerNote.setAttribute("aria-label", answerNote.placeholder);
  backField.placeholder = L("Note for the agent (optional)", "Ajana not (isteğe bağlı)");
  backField.setAttribute("aria-label", backField.placeholder);
  parts.removeHold.textContent = L("Remove hold", "Tutmayı kaldır");
  parts.preview.title = L("Go to tab", "Sekmeye git");
  popout.textContent = L("⧉ Pop out", "⧉ Ayır");
  popout.title = L("Watch this tab in a floating pop-out view", "Bu sekmeyi yüzen pop-out pencerede izle");
  parts.tlToggle.title = L("Show or hide recent steps", "Son adımları göster veya gizle");
  tlHistory.textContent = L("History ↗", "Geçmiş ↗");
  tlHistory.title = L("Open full agent history", "Tüm ajan geçmişini aç");
  parts.reload.textContent = L("Reload bridge", "Köprüyü yenile");
  parts.note.placeholder = L("What should the agent do?", "Ne yapılsın?");
  parts.target.setAttribute("aria-label", L("Destination session", "Hedef oturum"));
  parts.discard.textContent = L("Cancel", "Vazgeç");
}

function renderBridge({ hooks, bridge, status, reload }) {
  const { L } = hooks;
  const info = hooks.bridgeStatus();
  if (!info) return;
  bridge.hidden = false;
  const { version, onDisk, failed, pending } = info;
  const unknown = onDisk === "?" || version === "?";
  const label = failed
    ? L("Reload failed", "Yenileme başarısız")
    : unknown
      ? L("Version unknown", "Sürüm bilinmiyor")
      : version === "dev" && onDisk === "dev"
        ? L("Development", "Geliştirme")
        : version === onDisk
          ? L("In sync", "Eşleşiyor")
          : pending
            ? L("Update pending", "Güncelleme bekliyor")
            : L("Update ready", "Güncelleme hazır");
  status.textContent = `Bridge ${version} · ${label}`;
  status.title = L(`On disk: ${onDisk}`, `Diskte: ${onDisk}`);
  reload.hidden = unknown || pending || version === onDisk || onDisk === "dev";
}

function setFavicon(img, src) {
  if (src) img.src = src;
  else img.removeAttribute("src");
}

function button({ node }, cls, text, title, onClick) {
  const b = node("button", cls, text);
  b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

export function render(parts, model) {
  const { L } = parts.hooks;
  const { el, spark, text, stop } = parts;
  const { theme, stopped, card, pick } = model;
  spark.title = theme.name;
  spark.style.background = `url("${agentIcon(theme)}") center / contain no-repeat`;
  spark.style.animation = theme.id === "claude" && !stopped ? "" : "none";
  el.setAttribute("aria-label", theme.name);
  el.setAttribute("state", model.state);
  el.toggleAttribute("taken", model.taken);
  el.toggleAttribute("fresh", model.fresh);
  applyTheme(el, model.colors);
  // why: Opening the review focuses a field, which needs the state attribute and can change what follows.
  drawReview(parts, model.review);
  if (!model.visible) parts.hovered = parts.focused = false;
  if (!model.foldable) parts.folded = false;
  el.toggleAttribute("folded", parts.folded);
  parts.reviewFold.textContent = parts.folded ? "▼" : "▲";
  const { waiting } = model;
  const open = !!waiting && (parts.hovered || parts.focused || waiting.left > 0);
  const closed = !!waiting && !open;
  el.toggleAttribute("open", open);
  const draft = card && parts.answerNote.value.trim() ? "✎ " : "";
  parts.host.textContent = stopped || closed ? "" : model.site;
  if (stopped) text.textContent = L(`${theme.name} is stopped`, `${theme.name} durduruldu`);
  else if (closed)
    text.textContent =
      draft + (model.message.startsWith(theme.name) ? model.message : `${theme.name}: ${model.message}`);
  else text.textContent = `${theme.name} · ${model.action}`;
  parts.hint.textContent = model.hint;
  renderPick(parts, pick);
  setFavicon(parts.favicon, stopped ? null : model.icon);
  stop.textContent = stopped ? L("Resume", "Devam et") : "";
  parts.pickCancel.title = model.pickTitle;
  stop.title = stopped ? "" : model.stopTitle;
  renderCard(parts, model);
  renderMode(parts, model.mode);
  renderWorkers(parts, model.worker, model.stopTitle);
  renderTake(parts, model.take, model.state);
  renderTimeline(parts, model.steps, model.history);
}

// why: Rebuilding the review panel on unrelated renders would lose the user's focus and typing.
function drawReview(parts, review) {
  if (!review) {
    parts.reviewView?.dispose();
    parts.reviewView = null;
    parts.reviewVersion = -1;
    parts.reviewHost.replaceChildren();
    return;
  }
  if (parts.reviewVersion === review.version) return;
  const first = parts.reviewView === null;
  const mode = parts.reviewMode;
  parts.reviewView?.dispose();
  const { model } = review;
  const { hooks } = parts;
  parts.reviewView = renderReview(parts.doc, model, {
    changed: () => hooks.reviewChanged(),
    save: () => hooks.answerRecording("done", model.result()),
    cancel: () => hooks.answerRecording("cancelled"),
    setTimeout: hooks.setTimeout,
    clearTimeout: hooks.clearTimeout,
  });
  parts.reviewVersion = review.version;
  parts.reviewMode = model.mode;
  parts.reviewHost.replaceChildren(parts.reviewView.node);
  if (first || mode !== model.mode) parts.reviewView.focus?.();
}

function renderPick(parts, pick) {
  const { L } = parts.hooks;
  const { el, pickToggle, target, node } = parts;
  const collapsible = !!pick?.collapsible;
  const collapsed = collapsible && !pick.expanded;
  el.toggleAttribute("pick-collapsible", collapsible);
  el.toggleAttribute("pick-collapsed", collapsed);
  if (collapsible) {
    pickToggle.textContent = collapsed ? L("Note / Send ▾", "Not / Gönder ▾") : "▴";
    pickToggle.classList.toggle("primary", collapsed);
    pickToggle.title = collapsed
      ? L("Open note and send panel (Enter)", "Not ve gönder panelini aç (Enter)")
      : L("Fold panel to keep picking", "Seçime devam etmek için paneli katla");
  }
  if (!pick) return;
  const options = [...pick.targets, { id: "", name: L("Clipboard", "Pano") }].map((destination) => {
    const option = node("option", "", destination.name);
    option.value = destination.id;
    return option;
  });
  target.replaceChildren(...options);
  target.value = pick.targetId;
}

function renderCard(parts, { card, message, buttonsOnLine, canGo }) {
  const { L } = parts.hooks;
  const { cardPager, cardPrev, cardCount, cardNext, answerNote, choices, goto, ok, stop, node } = parts;
  cardPager.hidden = !card || card.count < 2;
  if (card) {
    cardPrev.disabled = card.index === 0;
    cardNext.disabled = card.index === card.count - 1;
    cardNext.toggleAttribute("unseen", card.unseen);
    cardCount.toggleAttribute("unseen", card.unseen);
    const others = card.others.map((agent) => {
      const mini = node("span", "mini");
      mini.title = agent.name;
      mini.style.backgroundImage = `url("${agentIcon(agent)}")`;
      return mini;
    });
    cardCount.replaceChildren(`${card.index + 1}/${card.count}`, ...others);
    if (parts.noteFor !== card.id) {
      answerNote.value = "";
      parts.noteFor = card.id;
    }
  }
  if (parts.choicesFor !== card?.id) {
    parts.choicesFor = card?.id;
    choices.replaceChildren(
      ...(card?.options ?? []).map((option) => {
        const choice = node("button", "choice", option);
        choice.addEventListener("click", () => parts.hooks.answer("done", answerNote.value.trim(), option));
        return choice;
      }),
    );
  }
  parts.message.textContent = message;
  answerNote.hidden = !card;
  choices.hidden = !card?.options.length;
  if (buttonsOnLine !== parts.buttonsOnLine) {
    parts.buttonsOnLine = buttonsOnLine;
    if (buttonsOnLine) parts.row.append(parts.buttons, stop);
    else parts.footer.append(parts.buttons);
  }
  goto.hidden = !canGo;
  ok.hidden = !(card && card.done && !card.options.length);
  ok.textContent = card?.labels.ok ?? L("OK", "Tamam");
  parts.cancel.textContent = card?.labels.cancel ?? L("Cancel", "Vazgeç");
  goto.classList.toggle("primary", ok.hidden);
}

function renderMode(parts, current) {
  const { L } = parts.hooks;
  const text = { ask: L("ask", "onaylı"), auto: L("auto", "otomatik"), custom: L("custom", "özel") }[current];
  const title = {
    ask: L(
      "Agents ask before every action. Click to switch mode",
      "Ajanlar her işlemde izin istiyor. Mod değiştirmek için tıkla",
    ),
    auto: L(
      "Agents ask only before risky actions. Click to switch mode",
      "Ajanlar yalnızca riskli işlemlerde izin istiyor. Mod değiştirmek için tıkla",
    ),
    custom: L(
      "Agents follow your permissions.jsonc. Click to switch mode",
      "Ajanlar senin permissions.jsonc kurallarına uyuyor. Mod değiştirmek için tıkla",
    ),
  }[current];
  for (const mode of [parts.mode, parts.cardMode]) {
    mode.setAttribute("mode", current);
    mode.textContent = text;
    mode.title = title;
  }
}

function renderWorkers(parts, worker, stopTitle) {
  const { hooks, node, wIcon, lock, holdline, pager } = parts;
  const { L } = hooks;
  parts.workers.toggleAttribute("others", !!worker);
  if (!worker) return;
  const { agent, hold, icons } = worker;
  wIcon.style.backgroundImage = `url("${agentIcon(agent)}")`;
  wIcon.title = agent.name;
  parts.wHost.textContent = worker.site;
  parts.wText.textContent = `${agent.name} · ${worker.action}`;
  setFavicon(parts.wFavicon, worker.icon);
  lock.hidden = !hold;
  holdline.toggleAttribute("hold", !!hold);
  if (hold) {
    lock.textContent = `🔒 ${hold.endsIn}`;
    lock.style.color = agent.accent;
    const origin = hold.noWorkaround?.replace(/^https?:\/\//, "");
    const site = origin ? L(` · also blocks ${origin} in other tabs`, ` · ${origin} başka sekmelerde de kapalı`) : "";
    parts.holdText.textContent = `“${hold.reason}”${site}`;
  }
  pager.hidden = !icons;
  if (icons) {
    const buttons = icons.map((icon) => {
      const av = button(parts, "av", null, icon.agent.name, () => hooks.selectWorker(icon.session));
      av.style.backgroundImage = `url("${agentIcon(icon.agent)}")`;
      av.style.setProperty("--c", icon.agent.accent);
      for (const name of ["on", "recent", "locked"]) av.toggleAttribute(name, icon[name]);
      return av;
    });
    if (worker.more > 0) buttons.push(node("span", "more", `+${worker.more}`));
    parts.icons.replaceChildren(...buttons);
  }
  parts.wStop.title = stopTitle;
}

function renderTake(parts, { browser, takeover, draft }, state) {
  const { L } = parts.hooks;
  const { take, wText } = parts;
  take.hidden = !takeover || (!takeover.taken && state !== "working");
  parts.el.toggleAttribute("giving", !!takeover?.taken && state === "working" && (parts.hovered || parts.focused));
  if (!takeover) return;
  take.toggleAttribute("on", takeover.taken);
  take.textContent = takeover.taken ? L("Give back", "Geri ver") : L("Take over", "Devral");
  take.title = takeover.taken
    ? L("The agent continues in this tab", "Ajan bu sekmede devam eder")
    : L("The agent waits; the tab stays with it", "Ajan bekler; sekme onda kalır");
  if (parts.backFor !== browser) {
    parts.backFor = browser;
    parts.backField.value = draft;
  }
  if (takeover.taken && draft.trim()) wText.textContent = `✎ ${wText.textContent}`;
}

function formatDuration(step) {
  if (step.status === "running") return "…";
  if (step.durationMs == null) return "";
  if (step.durationMs < 1000) return `${Math.round(step.durationMs)}ms`;
  if (step.durationMs < 10_000) return `${(step.durationMs / 1000).toFixed(1)}s`;
  return `${Math.round(step.durationMs / 1000)}s`;
}

const STEP_GLYPHS = { running: "●", ok: "✓", error: "✕", cancelled: "⊘" };

function renderTimeline(parts, steps, history) {
  const { L } = parts.hooks;
  const { timeline, tlToggle, tlList, node } = parts;
  const hasSteps = steps.length > 0;
  const open = hasSteps && parts.tlOpen;
  timeline.toggleAttribute("has-steps", hasSteps);
  timeline.toggleAttribute("open", open);
  parts.el.toggleAttribute("timeline-open", open);
  parts.tlHistory.hidden = !history;
  if (hasSteps) {
    const arrow = open ? "▾" : "▸";
    tlToggle.textContent = L(`${arrow} Recent steps (${steps.length})`, `${arrow} Son adımlar (${steps.length})`);
  }
  const rows = (open ? [...steps].reverse() : []).map((step) => {
    const row = node("div", "tl-row");
    row.setAttribute("status", step.status);
    const dot = node("span", "tl-dot", STEP_GLYPHS[step.status] ?? "•");
    dot.setAttribute("status", step.status);
    const failed = step.status === "error" && !!step.error;
    const detailText = failed ? step.error : step.detail;
    const detail = node("span", "tl-detail", detailText);
    detail.toggleAttribute("error", failed);
    if (detailText) detail.title = detailText;
    row.append(
      dot,
      node("span", "tl-label", step.label || step.tool),
      detail,
      node("span", "tl-dur", formatDuration(step)),
    );
    return row;
  });
  tlList.replaceChildren(...rows);
}

export function lockCompose(parts) {
  const { L } = parts.hooks;
  parts.target.disabled = true;
  parts.send.disabled = true;
  parts.send.textContent = L("Sending…", "Gönderiliyor…");
  parts.note.disabled = true;
  for (const field of parts.elementFields) field.disabled = true;
}

export function renderCompose(parts, { items, activeIndex, count, keep, canRemove, canStep }) {
  const { L } = parts.hooks;
  const { note, target, send } = parts;
  note.disabled = false;
  target.disabled = false;
  send.disabled = false;
  send.textContent = L("Send", "Gönder");
  const saved = new Map();
  if (keep) parts.elementFields.forEach((field, i) => saved.set(parts.elementIds[i] ?? i, field.value));
  else {
    note.value = "";
    parts.openItemNotes.clear();
  }
  note.placeholder =
    count > 1
      ? L("Note for all elements (optional)", "Tüm öğeler için not (isteğe bağlı)")
      : L("What should the agent do?", "Ne yapılsın?");
  parts.elementFields = [];
  parts.elementIds = [];
  const rows = [];
  const addRow = (id, { row, field }) => {
    rows.push(row);
    parts.elementFields.push(field);
    parts.elementIds.push(id);
  };
  if (Array.isArray(items)) {
    if (items.length > 1)
      items.forEach((item, i) =>
        addRow(
          item.id,
          itemRow(parts, item, i, { active: i === activeIndex, saved: saved.get(item.id) ?? "", canRemove }),
        ),
      );
  } else if (count > 1) {
    for (let i = 0; i < count; i++) addRow(i, elementRow(parts, i, saved.get(i) ?? ""));
  }
  parts.elementNotes.replaceChildren(...rows);
  renderPickBar(parts, Array.isArray(items) ? items : [], { activeIndex, canRemove, canStep });
}

function numberBadge({ node }, index, item) {
  const badge = node("span", "number", String(index + 1));
  if (item?.color) {
    badge.style.background = item.color;
    badge.style.color = item.fg ?? "#fff";
  }
  return badge;
}

function removeButton(parts, cls, index) {
  const { L, removePick } = parts.hooks;
  return button(parts, cls, "×", L("Remove item", "Öğeyi çıkar"), () => removePick(index));
}

function itemRow(parts, item, index, { active, saved, canRemove }) {
  const { L } = parts.hooks;
  const { node, openItemNotes } = parts;
  const row = node("div", "pick-item");
  if (active) row.setAttribute("data-active", "true");
  const top = node("div", "pick-row");
  const label = node("span", "pick-label", item.label);
  label.title = item.breadcrumb || item.label;
  const field = node("textarea", "pick-item-note");
  field.placeholder = L(`Note for ${item.label} (optional)`, `${item.label} için not (isteğe bağlı)`);
  field.value = saved;
  field.hidden = !saved.trim() && !openItemNotes.has(item.id);
  field.addEventListener("keydown", parts.onNoteKey);
  const noteButton = button(parts, "note-btn", "✎", L("Add note for this item", "Bu öğeye not ekle"), () => {
    field.hidden = !field.hidden;
    if (!field.hidden) {
      openItemNotes.add(item.id);
      field.focus();
    } else openItemNotes.delete(item.id);
  });
  const markNote = () => noteButton.toggleAttribute("has-note", !!field.value.trim());
  markNote();
  field.addEventListener("input", markNote);
  top.append(numberBadge(parts, index, item), label, noteButton);
  if (canRemove) top.append(removeButton(parts, "rm-pick", index));
  row.append(top, field);
  return { row, field };
}

function elementRow(parts, index, saved) {
  const { L } = parts.hooks;
  const { node } = parts;
  const number = index + 1;
  const row = node("div", "element-note");
  const field = node("textarea");
  field.placeholder = L(`Note for element ${number} (optional)`, `${number}. öğe için not (isteğe bağlı)`);
  field.value = saved;
  field.addEventListener("keydown", parts.onNoteKey);
  row.append(numberBadge(parts, index), field);
  return { row, field };
}

function renderPickBar(parts, items, { activeIndex, canRemove, canStep }) {
  const { L, stepPick } = parts.hooks;
  const { pickBar, node } = parts;
  const index =
    items.length === 1
      ? 0
      : items[activeIndex]?.kind === "element"
        ? activeIndex
        : items.findLastIndex((item) => item.kind === "element");
  const item = items[index];
  pickBar.hidden = !item;
  if (!item) return;
  const nodes = [numberBadge(parts, index, item), node("span", "pick-crumb", item.breadcrumb || item.label)];
  if (item.kind === "element" && canStep) {
    for (const [dir, glyph, title] of [
      ["up", "↑", L("Parent element", "Üst öğe")],
      ["down", "↓", L("Child element", "Alt öğe")],
      ["left", "←", L("Previous sibling", "Önceki kardeş")],
      ["right", "→", L("Next sibling", "Sonraki kardeş")],
    ])
      nodes.push(button(parts, "", glyph, title, () => stepPick(index, dir)));
  }
  if (items.length === 1 && canRemove) nodes.push(removeButton(parts, "", 0));
  pickBar.replaceChildren(...nodes);
}
