const { agentTheme, applyTheme, agentIcon } = ChromeUtils.importESModule(
  new URL("./Agent.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);
const { renderReview, REVIEW_CSS } = ChromeUtils.importESModule(
  new URL("./RecordingReview.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);

const XHTML = "http://www.w3.org/1999/xhtml";

const ID = "geckobridge-island";
const HIDE_AFTER = 4000;
const PREVIEW_WIDTH = 340;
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

const SPARK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path stroke="#d97757" stroke-width="2" stroke-linecap="round" d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.4 3.4l2.8 2.8M9.8 9.8l2.8 2.8M3.4 12.6l2.8-2.8M9.8 6.2l2.8-2.8"/></svg>`,
  );

const CSS = `
  #${ID} {
    position: fixed;
    z-index: 1001;
    translate: -50% 0;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    max-width: min(520px, 70vw);
    border-radius: 17px;
    background: rgba(14, 14, 14, 0.94);
    color: #f3f3f3;
    /* inner edge: keeps the pill apart from dark pages (e.g. YouTube's header) */
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    font: menu;
    font-size: 12.5px;
    transform-origin: top center;
    transition:
      opacity 0.2s ease,
      scale 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.25),
      translate 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.25);
    -moz-window-dragging: no-drag;

    &[hidden] {
      display: flex !important;
      opacity: 0;
      scale: 0.6;
      translate: -50% -12px;
      pointer-events: none;
    }

    /* waiting for the user: a pulse in the agent color */
    &:is([state="ask"], [state="dialog"]) {
      animation: geckobridge-glow 1.8s ease-in-out infinite;
    }

    & .row {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      padding: 0 5px 0 11px;
    }
    /* working: the agents' row is the island; asking: it sits under the card, smaller */
    &[state="working"] .main { display: none; }
    & .workers { display: none; }
    &[state="working"] .workers { display: flex; }
    &[taken] .workers[others] { display: flex; }
    &:is([state="ask"][open], [taken]:not([state="working"])) .workers[others] {
      display: flex;
      height: 30px;
      margin: 0 6px;
      padding-left: 5px;
      font-size: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    /* the card has its own */
    &[state="ask"] .workers :is(.mode, .stop) { display: none; }
    & .w-icon {
      flex: none;
      width: 15px;
      height: 15px;
      background: center / contain no-repeat;
    }
    & .pager {
      display: flex;
      align-items: center;
      gap: 3px;
      flex: none;
      &[hidden] { display: none; }
    }
    & .pager button.arr {
      width: 20px;
      height: 20px;
      padding: 0;
      font-size: 9px;
      &[disabled] { opacity: 0.3; cursor: default; }
    }
    & button.av {
      position: relative;
      width: 16px;
      height: 16px;
      padding: 0;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.07) center / 11px no-repeat;
      opacity: 0.55;
      &[on] { opacity: 1; box-shadow: 0 0 0 1.5px var(--c); }
      &[recent] { opacity: 1; box-shadow: 0 0 6px 1px var(--c); }
      &[locked]::after { content: "🔒"; position: absolute; right: -4px; bottom: -4px; font-size: 8px; }
    }
    & .more, & .count {
      flex: none;
      font-size: 11px;
      opacity: 0.7;
      padding: 0 3px;
    }
    & .count { display: flex; align-items: center; gap: 4px; }
    & .mini {
      width: 11px;
      height: 11px;
      background: center / contain no-repeat;
      opacity: 0.8;
    }
    /* a question came while the user reads another card */
    & button.arr[unseen] { position: relative; }
    & button.arr[unseen]::after {
      content: "";
      position: absolute;
      top: -2px;
      right: -2px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #ff6b6b;
      box-shadow: 0 0 0 2px rgba(14, 14, 14, 0.94);
    }
    & .count[unseen] { animation: geckobridge-blink 0.6s ease-in-out 3; }
    /* tab_work hold of the agent shown: a lock and the time left; on hover why, and Remove hold */
    & .lock {
      flex: none;
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      white-space: nowrap;
      &[hidden] { display: none; }
    }
    & .holdline {
      display: none;
      align-items: center;
      gap: 8px;
      padding: 0 12px 9px 34px;
      font-size: 11.5px;
      & span { opacity: 0.8; }
      & button { margin-left: auto; height: 22px; font-size: 11px; }
    }
    &[previewing][state="working"] .holdline[hold] { display: flex; }

    & .spark {
      flex: none;
      width: 14px;
      height: 14px;
      background: url("${SPARK}") center / contain no-repeat;
      animation: geckobridge-spin 2.4s linear infinite;
    }
    &[state="stopped"] .spark {
      animation: none;
      filter: grayscale(1);
      opacity: 0.5;
    }

    & .info {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
      cursor: pointer;
    }
    & .favicon {
      flex: none;
      width: 14px;
      height: 14px;
      border-radius: 3px;

      &:not([src]) { display: none; }
    }
    & .host {
      flex: none;
      opacity: 0.5;
      &:empty { display: none; }
    }
    & .action {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-weight: 500;
    }

    & button {
      appearance: none;
      flex: none;
      margin: 0;
      padding: 0 12px;
      height: 24px;
      border: none;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      color: inherit;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;

      &:hover { background: rgba(255, 255, 255, 0.2); }
      &.primary {
        background: var(--zen-agent-accent, #d97757);
        color: var(--zen-agent-foreground, #fff);
        &:hover { background: var(--zen-agent-hover, #e08667); }
      }
    }

    /* mode: "auto" / "ask"; toggles on click (on the agents' row) */
    & .mode {
      padding: 0 9px;
      background: none;
      font-weight: 500;
      font-size: 11px;
      opacity: 0.55;

      &:hover { opacity: 1; background: rgba(255, 255, 255, 0.1); }
      &[mode="ask"] { opacity: 0.9; color: var(--zen-agent-accent, #e8a58e); }
    }

    /* take over: on the row of the tab the user looks at; the same place gives it back */
    & .take {
      padding: 0 9px;
      font-size: 11px;
      &[hidden] { display: none; }
      &[on] {
        background: var(--zen-agent-accent, #d97757);
        color: var(--zen-agent-foreground, #fff);
        &:hover { background: var(--zen-agent-hover, #e08667); }
      }
    }
    &[taken] .workers .mode, &[taken]:not([state="working"]) .workers .stop { display: none; }
    &[taken] .workers :is(.host, .favicon) { display: none; }
    &[taken] .preview, &[taken] .timeline { display: none !important; }
    & .back-note {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 0.22s ease;
      overflow: hidden;
      & textarea { min-height: 0; height: 0; padding-block: 0; width: auto; margin: 0 10px; visibility: hidden; }
    }
    &[giving] .back-note { grid-template-rows: 1fr; }
    &[giving] .back-note textarea { height: 32px; padding-block: 7px; margin-bottom: 9px; visibility: visible; }

    /* stop: a small round ■; once stopped, a colored "Resume" */
    & .stop {
      display: grid;
      place-items: center;
      width: 24px;
      padding: 0;

      &::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: currentColor;
      }
    }
    &[state="stopped"] .stop {
      width: auto;
      padding: 0 12px;
      background: var(--zen-agent-accent, #d97757);
      color: var(--zen-agent-foreground, #fff);

      &::before { display: none; }
      &:hover { background: var(--zen-agent-hover, #e08667); }
    }
    &:is([state="picking"], [state="compose"], [state="sent"]) .main .stop { display: none; }
    &:is([state="picking"], [state="compose"], [state="sent"]) .spark { animation: none; }

    & .hint {
      flex: none;
      opacity: 0.5;
      font-size: 11.5px;
      &:empty { display: none; }
    }

    /* element picked: "What should happen?" */
    & .compose {
      display: none;
      flex-direction: column;
      gap: 7px;
      padding: 0 10px 10px 33px;
    }
    &[state="compose"] .compose { display: flex; }
    &[state="compose"][pick-collapsed] .compose { display: none; }
    & .pick-toggle, & .pick-cancel { display: none; }
    &[state="compose"][pick-collapsible] .pick-toggle {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 0 9px;
      font-size: 11.5px;
    }
    &[state="compose"][pick-collapsed] .pick-cancel {
      display: grid;
      place-items: center;
      width: 24px;
      padding: 0;
      font-size: 13px;
    }
    & textarea {
      appearance: none;
      box-sizing: border-box;
      width: 400px;
      max-width: 100%;
      height: 46px;
      margin: 0;
      padding: 7px 9px;
      resize: none;
      border: none;
      border-radius: 9px;
      outline: none;
      background: rgba(255, 255, 255, 0.08);
      color: inherit;
      font: inherit;
      line-height: 1.4;

      &:focus { box-shadow: inset 0 0 0 1px rgba(var(--zen-agent-rgb, 217, 119, 87), 0.7); }
      /* the note on an approval question: one line, sent with either button */
      &.answer-note { height: 32px; }
      &::placeholder { color: rgba(243, 243, 243, 0.45); }
    }
    & .element-notes {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: min(168px, 30vh);
      overflow-y: auto;
      padding-right: 2px;
      &:empty { display: none; }
    }
    & .element-note {
      display: flex;
      align-items: center;
      gap: 6px;
      & .number { flex: none; width: 16px; text-align: center; opacity: 0.7; font-size: 11.5px; }
      & textarea { flex: 1; width: auto; height: 32px; }
    }
    & .pick-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 2px 5px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      &[data-active] { background: rgba(255, 255, 255, 0.09); }
      & .pick-row {
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 22px;
      }
      & .number {
        flex: none;
        min-width: 18px;
        height: 18px;
        padding: 0 4px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 10.5px;
        font-weight: 700;
        box-sizing: border-box;
      }
      & .pick-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-family: ui-monospace, monospace;
        font-size: 11px;
        opacity: 0.92;
      }
      & button.note-btn, & button.rm-pick {
        flex: none;
        width: 20px;
        height: 20px;
        padding: 0;
        font-size: 11px;
        opacity: 0.72;
        &:hover { opacity: 1; }
      }
      & button.note-btn[has-note] {
        opacity: 1;
        background: rgba(var(--zen-agent-rgb, 217, 119, 87), 0.3);
      }
      & textarea.pick-item-note {
        width: 100%;
        height: 30px;
        padding: 5px 8px;
        font-size: 11.5px;
        &[hidden] { display: none; }
      }
    }
    & .compose-footer {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    & .target {
      flex: 1; min-width: 0; max-width: 280px;
      background: #252525; color: inherit; border: 1px solid #555;
      border-radius: 6px; padding: 4px; font: inherit; font-size: 11.5px;
    }

    & .detail {
      display: none;
      flex-direction: column;
      gap: 10px;
      padding: 0 12px 11px 33px;
    }
    &:is([state="ask"], [state="dialog"]) .detail { display: flex; }
    /* waiting: one line with the message; the card unfolds below it (only .fold animates) */
    & :is(.fold, .clip) { display: contents; }
    &:is([state="ask"], [state="dialog"]) {
      width: min(460px, 70vw);

      & .fold {
        display: grid;
        grid-template-rows: 0fr;
        transition: grid-template-rows 0.22s ease;
      }
      & .clip {
        display: block;
        min-height: 0;
        overflow: hidden;
        visibility: hidden;
        transition: visibility 0.22s;
      }
      &[open] .fold { grid-template-rows: 1fr; }
      &[open] .clip { visibility: visible; }
    }
    & .card-footer {
      display: none;
      align-items: center;
      & .mode { margin-left: -9px; }
      & .buttons { margin-left: auto; }
    }
    &[state="ask"] .card-footer { display: flex; }
    & .review-fold { display: none; }
    &[state="review"] .review-fold { display: block; width: 24px; padding: 0; font-size: 9px; }
    &[state="review"][folded] .review-host { display: none; }
    & .message {
      white-space: pre-wrap;
      line-height: 1.45;
      font-weight: 500;
      max-height: 6.5em;
      overflow: auto;
    }
    /* live preview: on hover, a small live view of the agent's tab */
    & .preview {
      position: relative;
      display: none;
      padding: 0 6px 6px;
      cursor: pointer;

      & canvas {
        display: block;
        width: ${PREVIEW_WIDTH}px;
        max-height: 240px;
        object-fit: cover;
        object-position: top;
        border-radius: 11px;
        background: #000;
      }

      & button.popout {
        position: absolute;
        top: 8px;
        right: 14px;
        height: 24px;
        padding: 0 8px;
        border-radius: 8px;
        background: rgba(14, 14, 14, 0.82);
        color: #f3f3f3;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.18);
        font-size: 11px;
        opacity: 0.92;
        &:hover {
          background: rgba(30, 30, 30, 0.96);
          opacity: 1;
        }
      }
    }
    /* while a question is shown, the preview must not cover the page next to the buttons */
    &[previewing][state="working"] .preview { display: block; }
    &[timeline-open] .preview canvas { max-height: 185px; }

    /* live mini timeline: recent tool steps for the shown agent tab */
    & .timeline {
      display: none;
      flex-direction: column;
      gap: 3px;
      width: ${PREVIEW_WIDTH}px;
      max-width: calc(100% - 12px);
      box-sizing: border-box;
      margin: 0 6px 8px;
      padding: 4px 8px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 11px;
    }
    &[previewing][state="working"] .timeline[has-steps] { display: flex; }
    & .bridge-status {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin: 0 12px 8px;
      font-size: 11px;
      overflow-wrap: anywhere;
    }
    &[previewing][state="working"]:not([taken]) .bridge-status:not([hidden]) { display: flex; }
    & .bridge-status button { height: 20px; font-size: 11px; }
    & .bridge-status button[hidden] { display: none; }
    & .tl-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      & button.tl-toggle {
        flex: 1;
        min-width: 0;
        height: 20px;
        padding: 0 2px;
        background: none;
        text-align: left;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 10.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
        opacity: 0.72;
        &:hover { opacity: 1; background: none; }
      }
      & button.tl-history {
        height: 18px;
        padding: 0 7px;
        font-size: 10.5px;
        font-weight: 500;
        background: none;
        opacity: 0.68;
        &:hover { opacity: 1; background: rgba(255, 255, 255, 0.1); }
        &[hidden] { display: none; }
      }
    }
    & .timeline[open] .tl-head {
      padding-bottom: 3px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    }
    & .tl-list {
      display: none;
      flex-direction: column;
      gap: 2px;
      max-height: 132px;
      overflow-y: auto;
    }
    & .timeline[open] .tl-list { display: flex; }
    & .tl-row {
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 19px;
      padding: 1px 2px;
      border-radius: 5px;
      &[status="running"] { background: rgba(var(--zen-agent-rgb, 217, 119, 87), 0.14); }
      &[status="error"] { background: rgba(248, 113, 113, 0.12); }
    }
    & .tl-dot {
      flex: none;
      width: 13px;
      text-align: center;
      font-size: 10.5px;
      font-weight: 700;
      &[status="running"] {
        color: var(--zen-agent-accent, #d97757);
        animation: geckobridge-rec 1.1s ease-in-out infinite;
      }
      &[status="ok"] { color: #34d399; }
      &[status="error"] { color: #f87171; }
      &[status="cancelled"] { color: #fbbf24; }
    }
    & .tl-label {
      flex: none;
      max-width: 44%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
      color: rgba(243, 243, 243, 0.92);
    }
    & .tl-detail {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: ui-monospace, monospace;
      font-size: 10.5px;
      opacity: 0.65;
      &[error] { color: #fca5a5; opacity: 0.92; }
    }
    & .tl-dur {
      flex: none;
      margin-left: auto;
      font-variant-numeric: tabular-nums;
      font-size: 10.5px;
      opacity: 0.52;
      white-space: nowrap;
    }

    & .pick-bar {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 2px 0;
      font-size: 11px;
      color: rgba(255, 255, 255, 0.78);
      &[hidden] { display: none; }
      & .number {
        flex: none;
        min-width: 18px;
        height: 18px;
        padding: 0 4px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 10.5px;
        font-weight: 700;
        box-sizing: border-box;
      }
      & .pick-crumb {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-family: ui-monospace, monospace;
      }
      & button {
        height: 20px;
        min-width: 20px;
        padding: 0 5px;
        font-size: 10.5px;
      }
    }
    & .buttons {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }
    /* ask_user options: one button per answer, wrapping under the message */
    & .choices {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      &[hidden] { display: none; }
    }
    &[state="dialog"] .cancel { display: none; }
    & :is(.goto, .ok)[hidden] { display: none; }
${REVIEW_CSS}
  }

  @keyframes geckobridge-rec {
    50% { opacity: 0.45; }
  }

  @keyframes geckobridge-blink {
    50% { opacity: 0.25; }
  }

  @keyframes geckobridge-spin {
    to { rotate: 1turn; }
  }
  @keyframes geckobridge-glow {
    50% { box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(var(--zen-agent-rgb, 217, 119, 87), 0.6), 0 0 18px rgba(var(--zen-agent-rgb, 217, 119, 87), 0.45); }
  }
`;

const SENT_FOR = 2500;

export class Island {
  #agent = agentTheme({ id: "claude" });
  #windows = new Map();
  #sheet = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(CSS));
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
    const L = this.#L;
    if (this.#windows.has(win) || !win.gBrowser) return;
    const doc = win.document;
    win.windowUtils.loadSheet(this.#sheet, win.windowUtils.AUTHOR_SHEET);

    const node = (tag, cls, text) => {
      const n = doc.createElementNS(XHTML, tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const el = node("div");
    el.id = ID;
    el.hidden = true;
    const row = node("div", "row main");
    const recdot = node("span", "recdot");
    const spark = node("span", "spark");
    spark.title = "Claude";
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
    cardMode.addEventListener("click", () => this.#actions.toggleMode());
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
    mode.addEventListener("click", () => this.#actions.toggleMode());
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
    const removeHold = node("button", "");
    holdline.append(holdText, removeHold);
    const preview = node("div", "preview");

    const canvas = node("canvas");
    const popout = node("button", "popout");

    preview.append(canvas, popout);
    const timeline = node("div", "timeline");
    const tlHead = node("div", "tl-head");
    const tlToggle = node("button", "tl-toggle", L("▸ Recent steps", "▸ Son adımlar"));

    const tlHistory = node("button", "tl-history");

    tlHistory.hidden = !this.#actions.openHistory;
    tlHead.append(tlToggle, tlHistory);
    const tlList = node("div", "tl-list");
    timeline.append(tlHead, tlList);
    const bridge = node("div", "bridge-status");
    const status = node("span", "bridge-version");
    const reload = node("button", "bridge-reload");
    bridge.append(status, reload);
    bridge.hidden = true;
    const showBridge = () => {
      const info = this.#actions.bridgeStatus?.();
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
    };
    reload.addEventListener("click", (event) => {
      event.stopPropagation();
      this.#actions.reloadBridge();
      showBridge();
    });
    const compose = node("div", "compose");
    const note = node("textarea");

    const composeFooter = node("div", "compose-footer");
    const target = node("select", "target");

    target.addEventListener("change", () => {
      if (this.#pick?.mode !== "compose" || this.#pick.sending) return;
      this.#pick.targetId = target.value;
      const selected = this.#pick.targets.find((t) => t.id === target.value);
      this.#pick.agent = selected?.agent ?? agentTheme(null);
      this.#actions.selectTarget?.(selected);
      this.#render();
    });
    const discard = node("button", "");
    const send = node("button", "primary", L("Send", "Gönder"));
    composeFooter.append(target, discard, send);
    const elementNotes = node("div", "element-notes");
    const pickBar = node("div", "pick-bar");
    pickBar.hidden = true;
    compose.append(note, elementNotes, pickBar, composeFooter);
    const reviewHost = node("div", "review-host");
    el.append(row, fold, workers, backNote, holdline, reviewHost, compose, preview, timeline, bridge);
    doc.documentElement.append(el);

    const submit = () => {
      if (this.#pick?.mode !== "compose") return;
      const value = note.value.trim();
      const fields = this.#windows.get(win)?.elementFields ?? [];
      const notes = fields.map((field) => field.value.trim());
      if ((value || notes.some(Boolean)) && !this.#pick.sending) {
        this.#pick.sending = true;
        target.disabled = true;
        send.disabled = true;
        send.textContent = L("Sending…", "Gönderiliyor…");
        note.disabled = true;
        for (const field of fields) field.disabled = true;
        this.#actions.send(value, this.#pick.targetId, notes);
      } else note.focus();
    };
    send.addEventListener("click", submit);
    discard.addEventListener("click", () => this.#actions.cancelPick());
    const onNoteKey = (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submit();
      } else if (event.key === "Escape") {
        event.preventDefault();
        this.#actions.cancelPick();
      }
    };
    note.addEventListener("keydown", onNoteKey);

    const togglePickDrawer = () => {
      if (this.#pick?.mode !== "compose" || !this.#pick.collapsible) return;
      this.#pick.expanded = !this.#pick.expanded;
      this.#render();
      if (this.#pick.expanded) note.focus();
    };
    pickToggle.addEventListener("click", togglePickDrawer);
    pickCancel.addEventListener("click", () => this.#actions.cancelPick());

    const goTo = (browser) => {
      if (!this.#pick && browser) this.#actions.goTo(browser);
    };
    const mainBrowser = () => {
      const card = this.#card();
      return (card && this.#stateNow() === "ask" ? card.browser : this.#browser)?.deref();
    };
    info.addEventListener("click", () => {
      if (this.#pick?.mode === "compose" && this.#pick.collapsible) togglePickDrawer();
      else goTo(mainBrowser());
    });
    goto.addEventListener("click", () => goTo(mainBrowser()));
    wInfo.addEventListener("click", () => goTo(this.#worker()?.browser.deref()));
    preview.addEventListener("click", () => goTo(this.#previewBrowser()));
    popout.addEventListener("click", (event) => {
      event.stopPropagation();
      const targetBrowser = this.#previewBrowser();
      if (targetBrowser) {
        this.#stopPreview(win);
        this.#actions.popOut?.(targetBrowser);
      }
    });
    tlToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const parts = this.#windows.get(win);
      if (!parts) return;
      parts.tlOpen = !parts.tlOpen;
      this.#render();
    });
    tlHistory.addEventListener("click", (event) => {
      event.stopPropagation();
      this.#stopPreview(win);
      this.#actions.openHistory?.(win);
    });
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
    const hoverSoon = (on) => {
      this.#clearTimeout(hoverTimer);
      hoverTimer = this.#setTimeout(() => setOpen("hovered", on), on ? HOVER_IN : HOVER_OUT);
    };
    el.addEventListener("focusin", (event) =>
      setOpen("focused", event.target.localName === "textarea" || event.target.matches(":focus-visible")),
    );
    el.addEventListener("focusout", (event) => {
      if (!el.contains(event.relatedTarget)) setOpen("focused", false);
    });
    reviewFold.addEventListener("click", () => {
      const parts = this.#windows.get(win);
      parts.folded = !parts.folded;
      this.#render();
    });
    el.addEventListener("mouseenter", () => {
      showBridge();
      this.#hovering = true;
      hoverSoon(true);
      this.#clearTimeout(this.#unpinTimer);
      this.#startPreview(win);
    });
    el.addEventListener("mouseleave", () => {
      this.#hovering = false;
      hoverSoon(false);
      this.#stopPreview(win);
      this.#clearTimeout(this.#unpinTimer);
      this.#unpinTimer = this.#setTimeout(() => {
        this.#pinned = false;
        this.#render();
      }, UNPIN_AFTER);
    });
    prev.addEventListener("click", () => this.#stepWorker(-1));
    next.addEventListener("click", () => this.#stepWorker(1));
    removeHold.addEventListener("click", () => {
      const browser = this.#worker()?.browser.deref();
      if (browser) this.#actions.releaseHold?.(browser);
      this.#render();
    });
    const giveBack = (browser) => {
      const note = this.#drafts.get(browser) ?? "";
      this.#drafts.delete(browser);
      backField.value = "";
      backField.blur();
      // why: The row stays to show that the agent has the tab again, however long the user had it.
      const here = this.#here(win);
      if (here) this.#lastOn.set(browser, { session: here.session, agent: here.agent, at: Date.now() });
      this.#actions.giveBack(browser, note);
    };
    take.addEventListener("click", () => {
      const browser = win.gBrowser.selectedBrowser;
      if (this.#actions.takeover?.(browser)?.taken) giveBack(browser);
      else this.#actions.takeOver(browser);
      this.#render();
    });
    backField.addEventListener("input", () => {
      this.#drafts.set(win.gBrowser.selectedBrowser, backField.value);
    });
    backField.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      giveBack(win.gBrowser.selectedBrowser);
      this.#render();
    });
    cardPrev.addEventListener("click", () => this.#stepCard(-1));
    cardNext.addEventListener("click", () => this.#stepCard(1));
    // why: Note editing must retain the arrow keys.
    el.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key) || this.#stateNow() !== "ask") return;
      if (["TEXTAREA", "INPUT", "SELECT"].includes(event.target?.tagName?.toUpperCase())) return;
      event.preventDefault();
      this.#stepCard(event.key === "ArrowLeft" ? -1 : 1);
    });
    // why: Bind an answer to the card being displayed, including tab-less questions.
    const answer =
      (result, ...choice) =>
      () => {
        const card = this.#card();
        if (!card || this.#stateNow() !== "ask") return;
        if (card.browser && !card.browser.deref()) return;
        this.#actions.answer(card.key, result, answerNote.value.trim(), ...choice);
      };
    const recordingAnswer = (result) => () => {
      const browser = this.#browser?.deref();
      if (browser) this.#actions.answer(browser, result, "");
    };
    cancel.addEventListener("click", answer("cancelled"));
    ok.addEventListener("click", answer("done"));
    recCancel.addEventListener("click", recordingAnswer("cancelled"));
    recFinish.addEventListener("click", recordingAnswer("done"));
    const onStop = () => {
      if (this.#state === "stopped") this.#actions.resume();
      else this.#actions.stop();
    };
    stop.addEventListener("click", onStop);
    wStop.addEventListener("click", onStop);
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

    const localize = () => {
      reviewFold.title = L("Fold or unfold", "Katla ya da aç");
      recCancel.textContent = L("Cancel", "Vazgeç");
      recFinish.textContent = L("Finish", "Bitir");
      goto.textContent = L("Go to tab", "Sekmeye git");
      answerNote.placeholder = L("Note for the agent (optional)", "Ajana not (isteğe bağlı)");
      answerNote.setAttribute("aria-label", answerNote.placeholder);
      backField.placeholder = L("Note for the agent (optional)", "Ajana not (isteğe bağlı)");
      backField.setAttribute("aria-label", backField.placeholder);
      removeHold.textContent = L("Remove hold", "Tutmayı kaldır");
      preview.title = L("Go to tab", "Sekmeye git");
      popout.textContent = L("⧉ Pop out", "⧉ Ayır");
      popout.title = L("Watch this tab in a floating pop-out view", "Bu sekmeyi yüzen pop-out pencerede izle");
      tlToggle.title = L("Show or hide recent steps", "Son adımları göster veya gizle");
      tlHistory.textContent = L("History ↗", "Geçmiş ↗");
      tlHistory.title = L("Open full agent history", "Tüm ajan geçmişini aç");
      reload.textContent = L("Reload bridge", "Köprüyü yenile");
      note.placeholder = L("What should the agent do?", "Ne yapılsın?");
      target.setAttribute("aria-label", L("Destination session", "Hedef oturum"));
      discard.textContent = L("Cancel", "Vazgeç");
    };
    localize();
    this.#windows.set(win, {
      localize,
      el,
      row,
      footer,
      buttons,
      buttonsOnLine: false,
      cardMode,
      reviewFold,
      pickToggle,
      pickCancel,
      hovered: false,
      focused: false,
      folded: false,
      spark,
      favicon,
      host,
      text,
      hint,
      mode,
      stop,
      message,
      cancel,
      goto,
      ok,
      note,
      elementNotes,
      pickBar,
      elementFields: [],
      elementIds: [],
      openItemNotes: new Set(),
      onNoteKey,
      target,
      send,
      canvas,
      timeline,
      tlToggle,
      tlHistory,
      tlList,
      tlOpen: false,
      cardPager,
      cardPrev,
      cardCount,
      cardNext,
      workers,
      wIcon,
      wFavicon,
      wHost,
      wText,
      wStop,
      take,
      backField,
      backFor: null,
      lock,
      pager,
      prev,
      icons,
      next,
      holdline,
      holdText,
      previewing: false,
      onKey,
      onResize,
      onTabSelect,
      answerNote,
      choices,
      choicesFor: undefined,
      noteFor: undefined,
      answer,
      reviewHost,
      reviewView: null,
      reviewVersion: -1,
    });
    this.#render();
  }

  localize() {
    for (const parts of this.#windows.values()) parts.localize();
  }

  detach(win) {
    const parts = this.#windows.get(win);
    if (!parts) return;
    this.#windows.delete(win);
    parts.previewing = false;
    try {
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

  #fillChoices(win, card) {
    const parts = this.#windows.get(win);
    if (parts.choicesFor === card?.id) return;
    parts.choicesFor = card?.id;
    parts.choices.replaceChildren(
      ...(card?.options ?? []).map((option) => {
        const button = win.document.createElementNS(XHTML, "button");
        button.className = "choice";
        button.textContent = option;
        button.addEventListener("click", parts.answer("done", option));
        return button;
      }),
    );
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

  #reviewChanged() {
    if (!this.#review) return;
    this.#review.version++;
    this.#render();
  }

  // why: Rebuilding the review panel on unrelated renders would lose the user's focus and typing.
  #renderReview(win, parts, visible) {
    const review = this.#state === "review" && visible ? this.#review : null;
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
    const answer = (result, choice) => {
      const browser = this.#browser?.deref();
      if (browser) this.#actions.answer(browser, result, "", choice);
    };
    parts.reviewView = renderReview(win.document, review.model, {
      changed: () => this.#reviewChanged(),
      save: () => answer("done", review.model.result()),
      cancel: () => answer("cancelled"),
      setTimeout: this.#setTimeout,
      clearTimeout: this.#clearTimeout,
    });
    parts.reviewVersion = review.version;
    parts.reviewMode = review.model.mode;
    parts.reviewHost.replaceChildren(parts.reviewView.node);
    if (first || mode !== review.model.mode) parts.reviewView.focus?.();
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

  compose(browser, label, targets = [], targetId = "", count = 1, options = {}) {
    const L = this.#L;
    const { items = null, activeIndex = -1, preserveDraft = false, autoFocus = true } = options;
    this.#clearTimeout(this.#pickTimer);
    const keep = preserveDraft && this.#pick?.mode === "compose" && this.#pick.browser?.deref() === browser;
    const chosenId = keep && this.#pick.targetId ? this.#pick.targetId : targetId;
    const selected = targets.find((t) => t.id === chosenId);
    const collapsible = Array.isArray(items) && preserveDraft;
    const expanded = collapsible ? (keep ? !!this.#pick.expanded : !!autoFocus) : true;
    this.#pick = {
      mode: "compose",
      browser: new WeakRef(browser),
      label,
      targets,
      targetId: selected?.id ?? "",
      agent: selected?.agent ?? agentTheme(null),
      collapsible,
      expanded,
    };
    for (const parts of this.#windows.values()) {
      parts.note.disabled = false;
      parts.target.disabled = false;
      parts.send.disabled = false;
      parts.send.textContent = L("Send", "Gönder");
    }
    const styleBadge = (badge, item) => {
      if (item?.color) {
        badge.style.background = item.color;
        badge.style.color = item.fg ?? "#fff";
      }
    };
    for (const [win, parts] of this.#windows) {
      const savedById = new Map();
      if (keep) {
        parts.elementFields.forEach((field, idx) => {
          const key = parts.elementIds?.[idx] ?? idx;
          savedById.set(key, field.value);
        });
      } else {
        parts.note.value = "";
        parts.openItemNotes.clear();
      }
      parts.note.placeholder =
        count > 1
          ? L("Note for all elements (optional)", "Tüm öğeler için not (isteğe bağlı)")
          : L("What should the agent do?", "Ne yapılsın?");
      parts.elementFields = [];
      parts.elementIds = [];
      const rows = [];
      if (Array.isArray(items)) {
        for (let idx = 0; items.length > 1 && idx < items.length; idx++) {
          const item = items[idx];
          const number = idx + 1;
          const card = win.document.createElementNS(XHTML, "div");
          card.className = "pick-item";
          if (idx === activeIndex) card.setAttribute("data-active", "true");
          const top = win.document.createElementNS(XHTML, "div");
          top.className = "pick-row";
          const badge = win.document.createElementNS(XHTML, "span");
          badge.className = "number";
          badge.textContent = String(number);
          styleBadge(badge, item);
          const itemLabel = win.document.createElementNS(XHTML, "span");
          itemLabel.className = "pick-label";
          itemLabel.textContent = item.label;
          itemLabel.title = item.breadcrumb || item.label;
          const field = win.document.createElementNS(XHTML, "textarea");
          field.className = "pick-item-note";
          field.placeholder = L(`Note for ${item.label} (optional)`, `${item.label} için not (isteğe bağlı)`);
          const saved = keep ? (savedById.get(item.id) ?? "") : "";
          field.value = saved;
          const open = !!saved.trim() || parts.openItemNotes.has(item.id);
          field.hidden = !open;
          field.addEventListener("keydown", parts.onNoteKey);
          const noteBtn = win.document.createElementNS(XHTML, "button");
          noteBtn.className = "note-btn";
          noteBtn.textContent = "✎";
          noteBtn.title = L("Add note for this item", "Bu öğeye not ekle");
          noteBtn.toggleAttribute("has-note", !!saved.trim());
          field.addEventListener("input", () => {
            noteBtn.toggleAttribute("has-note", !!field.value.trim());
          });
          noteBtn.addEventListener("click", () => {
            field.hidden = !field.hidden;
            if (!field.hidden) {
              parts.openItemNotes.add(item.id);
              field.focus();
            } else {
              parts.openItemNotes.delete(item.id);
            }
          });
          top.append(badge, itemLabel, noteBtn);
          if (this.#actions.removePick) {
            const rm = win.document.createElementNS(XHTML, "button");
            rm.className = "rm-pick";
            rm.textContent = "×";
            rm.title = L("Remove item", "Öğeyi çıkar");
            rm.addEventListener("click", () => this.#actions.removePick(idx));
            top.append(rm);
          }
          card.append(top, field);
          rows.push(card);
          parts.elementFields.push(field);
          parts.elementIds.push(item.id);
        }
      } else {
        for (let number = 1; count > 1 && number <= count; number++) {
          const idx = number - 1;
          const row = win.document.createElementNS(XHTML, "div");
          row.className = "element-note";
          const badge = win.document.createElementNS(XHTML, "span");
          badge.className = "number";
          badge.textContent = String(number);
          const field = win.document.createElementNS(XHTML, "textarea");
          field.placeholder = L(`Note for element ${number} (optional)`, `${number}. öğe için not (isteğe bağlı)`);
          if (keep) field.value = savedById.get(idx) ?? "";
          field.addEventListener("keydown", parts.onNoteKey);
          row.append(badge, field);
          rows.push(row);
          parts.elementFields.push(field);
          parts.elementIds.push(idx);
        }
      }
      parts.elementNotes.replaceChildren(...rows);

      if (parts.pickBar) {
        let barIdx = -1;
        if (Array.isArray(items) && items.length) {
          if (items.length === 1) barIdx = 0;
          else if (activeIndex >= 0 && activeIndex < items.length && items[activeIndex].kind === "element") {
            barIdx = activeIndex;
          } else {
            for (let i = items.length - 1; i >= 0; i--) {
              if (items[i].kind === "element") {
                barIdx = i;
                break;
              }
            }
          }
        }
        const barItem = barIdx >= 0 ? items[barIdx] : null;
        parts.pickBar.hidden = !barItem;
        if (barItem) {
          const barNodes = [];
          const badge = win.document.createElementNS(XHTML, "span");
          badge.className = "number";
          badge.textContent = String(barIdx + 1);
          styleBadge(badge, barItem);
          barNodes.push(badge);
          const crumb = win.document.createElementNS(XHTML, "span");
          crumb.className = "pick-crumb";
          crumb.textContent = barItem.breadcrumb || barItem.label;
          barNodes.push(crumb);
          if (barItem.kind === "element" && this.#actions.stepPick) {
            for (const [dir, glyph, title] of [
              ["up", "↑", L("Parent element", "Üst öğe")],
              ["down", "↓", L("Child element", "Alt öğe")],
              ["left", "←", L("Previous sibling", "Önceki kardeş")],
              ["right", "→", L("Next sibling", "Sonraki kardeş")],
            ]) {
              const btn = win.document.createElementNS(XHTML, "button");
              btn.textContent = glyph;
              btn.title = title;
              btn.addEventListener("click", () => this.#actions.stepPick(barIdx, dir));
              barNodes.push(btn);
            }
          }
          if (items.length === 1 && this.#actions.removePick) {
            const rm = win.document.createElementNS(XHTML, "button");
            rm.textContent = "×";
            rm.title = L("Remove item", "Öğeyi çıkar");
            rm.addEventListener("click", () => this.#actions.removePick(0));
            barNodes.push(rm);
          }
          parts.pickBar.replaceChildren(...barNodes);
        }
      }
    }
    this.#render();
    if (autoFocus && expanded) {
      const owner = browser.ownerDocument?.defaultView;
      this.#windows.get(owner)?.note.focus();
    }
  }

  focusPickNote() {
    if (this.#pick?.mode === "compose" && this.#pick.collapsible && !this.#pick.expanded) {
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
    const split = (text) => (text.includes(" — ") ? text.split(" — ") : ["", text]);
    let [siteName, action] = split(card ? card.text : this.#text);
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
    const iconOf = (b) => {
      try {
        const win = b?.ownerDocument?.defaultView;
        return win?.gBrowser.getIcon(win.gBrowser.getTabForBrowser(b)) ?? null;
      } catch {
        return null;
      }
    };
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
      const { el, spark, favicon, host, text, hint, stop, message, cancel, goto, ok, target } = parts;
      spark.title = theme.name;
      spark.style.background = `url("${agentIcon(theme)}") center / contain no-repeat`;
      spark.style.animation = theme.id === "claude" && !stopped ? "" : "none";
      el.setAttribute("aria-label", theme.name);
      const anywhere = (state === "ask" && !card?.browser) || stopped;
      const own = this.#here(win);
      const taken = own?.taken ? own : null;
      const main = anywhere || (state !== "hidden" && win === owner);
      const visible = main || !!taken;
      // why: The way to give a tab back must not depend on what the island shows about another one.
      const winState = main ? state : taken ? "working" : state;
      const winWorker = taken && (winState !== "working" || !this.#pinned) ? taken : rowWorker;
      el.setAttribute("state", winState);
      el.toggleAttribute("taken", !!taken);
      el.toggleAttribute("fresh", state === "recording" && this.#fresh);
      applyTheme(el, main || !taken ? theme : taken.agent);
      this.#renderReview(win, parts, main);
      if (!visible) parts.hovered = parts.focused = false;
      if (state !== "review") parts.folded = false;
      el.toggleAttribute("folded", parts.folded);
      parts.reviewFold.textContent = parts.folded ? "▼" : "▲";
      const open = !!waiting && (parts.hovered || parts.focused || waiting.left > 0);
      const closed = !!waiting && !open;
      el.toggleAttribute("open", open);
      const pickCollapsible = pick?.mode === "compose" && !!pick.collapsible;
      const pickCollapsed = pickCollapsible && !pick.expanded;
      el.toggleAttribute("pick-collapsible", pickCollapsible);
      el.toggleAttribute("pick-collapsed", pickCollapsed);
      if (pickCollapsible) {
        parts.pickToggle.textContent = pickCollapsed ? L("Note / Send ▾", "Not / Gönder ▾") : "▴";
        parts.pickToggle.classList.toggle("primary", pickCollapsed);
        parts.pickToggle.title = pickCollapsed
          ? L("Open note and send panel (Enter)", "Not ve gönder panelini aç (Enter)")
          : L("Fold panel to keep picking", "Seçime devam etmek için paneli katla");
      }

      const asked = card ? card.message : this.#message;
      const draft = card && parts.answerNote.value.trim() ? "✎ " : "";
      host.textContent = stopped || closed ? "" : siteName;
      if (stopped) text.textContent = L(`${theme.name} is stopped`, `${theme.name} durduruldu`);
      else if (closed) text.textContent = draft + (asked.startsWith(theme.name) ? asked : `${theme.name}: ${asked}`);
      else text.textContent = `${theme.name} · ${action}`;
      hint.textContent = hintText;
      if (pick?.mode === "compose") {
        const options = [...pick.targets, { id: "", name: L("Clipboard", "Pano") }].map((destination) => {
          const option = win.document.createElementNS(XHTML, "option");
          option.value = destination.id;
          option.textContent = destination.name;
          return option;
        });
        target.replaceChildren(...options);
        target.value = pick.targetId;
      }
      if (icon && !stopped) favicon.src = icon;
      else favicon.removeAttribute("src");
      stop.textContent = stopped ? L("Resume", "Devam et") : "";
      parts.pickCancel.title = this.#shortcutTitle("pick");
      stop.title = stopped ? "" : this.#shortcutTitle("stop");

      parts.cardPager.hidden = !card || this.#cards.length < 2;
      if (card) {
        parts.cardPrev.disabled = cardIndex === 0;
        parts.cardNext.disabled = cardIndex === this.#cards.length - 1;
        parts.cardNext.toggleAttribute("unseen", this.#unseen);
        parts.cardCount.toggleAttribute("unseen", this.#unseen);
        const others = this.#cards
          .filter((c) => c !== card)
          .slice(0, 3)
          .map((c) => {
            const mini = win.document.createElementNS(XHTML, "span");
            mini.className = "mini";
            mini.title = c.agent.name;
            mini.style.backgroundImage = `url("${agentIcon(c.agent)}")`;
            return mini;
          });
        parts.cardCount.replaceChildren(`${cardIndex + 1}/${this.#cards.length}`, ...others);
        if (parts.noteFor !== card.id) {
          parts.answerNote.value = "";
          parts.noteFor = card.id;
        }
      }
      this.#fillChoices(win, card);
      message.textContent = card ? card.message : this.#message;
      parts.answerNote.hidden = !card;
      parts.choices.hidden = !card?.options.length;
      const onLine = state === "dialog" || !!card?.line;
      if (onLine !== parts.buttonsOnLine) {
        parts.buttonsOnLine = onLine;
        if (onLine) parts.row.append(parts.buttons, stop);
        else parts.footer.append(parts.buttons);
      }
      goto.hidden = !browser || win.gBrowser.selectedBrowser === browser;
      ok.hidden = !(card && card.done && !card.options.length);
      ok.textContent = card?.labels.ok ?? L("OK", "Tamam");
      cancel.textContent = card?.labels.cancel ?? L("Cancel", "Vazgeç");
      goto.classList.toggle("primary", ok.hidden);

      this.#renderMode(parts.mode);
      this.#renderMode(parts.cardMode);
      const winRows = winWorker === taken ? [taken, ...workers.filter((w) => w.session !== taken.session)] : workers;
      this.#renderWorkers(win, parts, winWorker, winWorker === rowWorker ? workerHolds : null, winRows, now);
      this.#renderTake(win, parts, winWorker, winState);
      this.#renderTimeline(win, parts, winWorker, winState);
      if (visible) this.#place(win);
      el.hidden = !visible;
    }
    this.#actions.onRender?.();
  }

  #renderWorkers(win, parts, worker, hold, workers, now) {
    const L = this.#L;
    const { workers: row, wIcon, wFavicon, wHost, wText, wStop, lock, pager, icons, holdline, holdText } = parts;
    row.toggleAttribute("others", !!worker);
    if (!worker) return;
    const [site, action] = worker.text.includes(" — ") ? worker.text.split(" — ") : ["", worker.text];
    wIcon.style.backgroundImage = `url("${agentIcon(worker.agent)}")`;
    wIcon.title = worker.agent.name;
    wHost.textContent = site;
    wText.textContent = `${worker.agent.name} · ${action}`;
    let favicon = null;
    try {
      const b = worker.browser.deref();
      const w = b?.ownerDocument?.defaultView;
      favicon = w?.gBrowser.getIcon(w.gBrowser.getTabForBrowser(b)) ?? null;
    } catch {}
    if (favicon) wFavicon.src = favicon;
    else wFavicon.removeAttribute("src");
    lock.hidden = !hold;
    if (hold) {
      lock.textContent = `🔒 ${hold.endsIn}`;
      lock.style.color = worker.agent.accent;
    }
    holdline.toggleAttribute("hold", !!hold);
    if (hold) {
      const origin = hold.noWorkaround?.replace(/^https?:\/\//, "");
      const site = origin ? L(` · also blocks ${origin} in other tabs`, ` · ${origin} başka sekmelerde de kapalı`) : "";
      holdText.textContent = `“${hold.reason}”${site}`;
    }
    pager.hidden = workers.length < 2;
    if (workers.length >= 2) {
      const shown = workers.slice(0, MAX_ICONS);
      if (!shown.includes(worker)) shown[MAX_ICONS - 1] = worker;
      const buttons = shown.map((w) => {
        const button = win.document.createElementNS(XHTML, "button");
        button.className = "av";
        button.title = w.agent.name;
        button.style.backgroundImage = `url("${agentIcon(w.agent)}")`;
        button.style.setProperty("--c", w.agent.accent);
        button.toggleAttribute("on", w === worker);
        button.toggleAttribute("recent", w !== worker && now - w.at < RECENT);
        const b = w.browser.deref();
        const theirs = b ? this.#actions.holdOf?.(b) : null;
        button.toggleAttribute("locked", theirs?.session === w.session);
        button.addEventListener("click", () => this.#selectWorker(w.session));
        return button;
      });
      const rest = workers.length - shown.length;
      if (rest > 0) {
        const more = win.document.createElementNS(XHTML, "span");
        more.className = "more";
        more.textContent = `+${rest}`;
        buttons.push(more);
      }
      icons.replaceChildren(...buttons);
    }
    wStop.title = this.#shortcutTitle("stop");
  }

  #renderTake(win, parts, worker, state) {
    const L = this.#L;
    const browser = win.gBrowser.selectedBrowser;
    const here = !!browser && worker?.browser.deref() === browser;
    const takeover = here ? this.#actions.takeover?.(browser) : null;
    const { take, backField, el } = parts;
    take.hidden = !takeover || (!takeover.taken && state !== "working");
    el.toggleAttribute("giving", !!takeover?.taken && state === "working" && (parts.hovered || parts.focused));
    if (!takeover) return;
    take.toggleAttribute("on", takeover.taken);
    take.textContent = takeover.taken ? L("Give back", "Geri ver") : L("Take over", "Devral");
    take.title = takeover.taken
      ? L("The agent continues in this tab", "Ajan bu sekmede devam eder")
      : L("The agent waits; the tab stays with it", "Ajan bekler; sekme onda kalır");
    if (parts.backFor !== browser) {
      parts.backFor = browser;
      backField.value = this.#drafts.get(browser) ?? "";
    }
    if (takeover.taken && this.#drafts.get(browser)?.trim()) parts.wText.textContent = `✎ ${parts.wText.textContent}`;
  }

  #renderTimeline(win, parts, worker, state) {
    const L = this.#L;
    const { el, timeline, tlToggle, tlHistory, tlList } = parts;
    const browser = state === "working" ? worker?.browser?.deref() : null;
    const steps = browser ? (this.#steps.get(browser) ?? []) : [];
    const hasSteps = steps.length > 0;
    const open = hasSteps && parts.tlOpen;
    timeline.toggleAttribute("has-steps", hasSteps);
    timeline.toggleAttribute("open", open);
    el.toggleAttribute("timeline-open", open);
    tlHistory.hidden = !this.#actions.openHistory;
    if (!hasSteps) {
      tlList.replaceChildren();
      return;
    }
    const arrow = open ? "▾" : "▸";
    tlToggle.textContent = L(`${arrow} Recent steps (${steps.length})`, `${arrow} Son adımlar (${steps.length})`);
    if (!open) {
      tlList.replaceChildren();
      return;
    }
    const formatDuration = (step) => {
      if (step.status === "running") return "…";
      if (step.durationMs == null) return "";
      if (step.durationMs < 1000) return `${Math.round(step.durationMs)}ms`;
      if (step.durationMs < 10_000) return `${(step.durationMs / 1000).toFixed(1)}s`;
      return `${Math.round(step.durationMs / 1000)}s`;
    };
    const glyphFor = { running: "●", ok: "✓", error: "✕", cancelled: "⊘" };
    const rows = [...steps].reverse().map((step) => {
      const row = win.document.createElementNS(XHTML, "div");
      row.className = "tl-row";
      row.setAttribute("status", step.status);
      const dot = win.document.createElementNS(XHTML, "span");
      dot.className = "tl-dot";
      dot.setAttribute("status", step.status);
      dot.textContent = glyphFor[step.status] ?? "•";
      const label = win.document.createElementNS(XHTML, "span");
      label.className = "tl-label";
      label.textContent = step.label || step.tool;
      const detail = win.document.createElementNS(XHTML, "span");
      detail.className = "tl-detail";
      const detailText = step.status === "error" && step.error ? step.error : step.detail;
      detail.textContent = detailText;
      detail.toggleAttribute("error", step.status === "error" && !!step.error);
      if (detailText) detail.title = detailText;
      const dur = win.document.createElementNS(XHTML, "span");
      dur.className = "tl-dur";
      dur.textContent = formatDuration(step);
      row.append(dot, label, detail, dur);
      return row;
    });
    tlList.replaceChildren(...rows);
  }

  #renderMode(mode) {
    const L = this.#L;
    mode.setAttribute("mode", this.#mode);
    mode.textContent = { ask: L("ask", "onaylı"), auto: L("auto", "otomatik"), custom: L("custom", "özel") }[
      this.#mode
    ];
    mode.title = {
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
    }[this.#mode];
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
    parts.el.style.top = `${r.top + 8}px`;
    parts.el.style.left = `${r.left + r.width / 2}px`;
  }
}
