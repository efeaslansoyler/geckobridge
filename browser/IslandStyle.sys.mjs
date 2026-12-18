const { REVIEW_CSS } = ChromeUtils.importESModule(
  new URL("./RecordingReview.sys.mjs", import.meta.url).href + new URL(import.meta.url).search,
);

export const ISLAND_ID = "geckobridge-island";
export const PREVIEW_WIDTH = 340;

const SPARK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path stroke="#d97757" stroke-width="2" stroke-linecap="round" d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.4 3.4l2.8 2.8M9.8 9.8l2.8 2.8M3.4 12.6l2.8-2.8M9.8 6.2l2.8-2.8"/></svg>`,
  );

export const ISLAND_CSS = `
  #${ISLAND_ID} {
    /* default agent colors; applyTheme overrides them inline */
    --geckobridge-agent-accent: #d97757;
    --geckobridge-agent-hover: #e08667;
    --geckobridge-agent-rgb: 217, 119, 87;
    --geckobridge-agent-foreground: #fff;
    --island-surface: var(--geckobridge-surface, rgba(14, 14, 14, 0.94));
    --island-text: var(--geckobridge-text, #f3f3f3);
    --island-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
    --island-fill: var(--geckobridge-fill, rgba(255, 255, 255, 0.1));
    --island-fill-hover: var(--geckobridge-fill-hover, rgba(255, 255, 255, 0.2));
    --island-line: var(--geckobridge-line, rgba(255, 255, 255, 0.07));

    position: fixed;
    z-index: 1001;
    top: calc(var(--_gb-panel-top) + 8px);
    left: calc(var(--_gb-panel-left) + var(--_gb-panel-width) / 2);
    translate: -50% 0;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    max-width: min(520px, 70vw);
    border-radius: var(--geckobridge-radius, 17px);
    background: var(--island-surface);
    color: var(--island-text);
    /* inner edge: keeps the pill apart from dark pages (e.g. YouTube's header) */
    box-shadow: var(--island-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    font: menu;
    font-size: 12.5px;
    transform-origin: top center;
    transition:
      opacity 0.2s ease,
      scale 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.25),
      transform 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.25);
    -moz-window-dragging: no-drag;

    &[hidden] {
      display: flex !important;
      opacity: 0;
      scale: 0.6;
      transform: translateY(-12px);
      pointer-events: none;
    }

    & .body { display: contents; }
    &[data-geckobridge-layout="island"] :is(.main, .fold) { order: -1; }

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
      box-shadow: 0 0 0 2px var(--island-surface);
    }
    & .count[unseen] { animation: geckobridge-blink 0.6s ease-in-out 3; }
    /* tab_work hold of the agent shown: a lock and the time left; on hover why, and Remove hold */
    & .lock {
      flex: none;
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--island-fill);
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
      background: var(--island-fill);
      color: inherit;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;

      &:hover { background: var(--island-fill-hover); }
      &.primary {
        background: var(--geckobridge-agent-accent);
        color: var(--geckobridge-agent-foreground);
        &:hover { background: var(--geckobridge-agent-hover); }
      }
    }

    /* mode: "auto" / "ask"; toggles on click (on the agents' row) */
    & .mode {
      padding: 0 9px;
      background: none;
      font-weight: 500;
      font-size: 11px;
      opacity: 0.55;

      &:hover { opacity: 1; background: var(--island-fill); }
      &[mode="ask"] { opacity: 0.9; color: var(--geckobridge-agent-accent); }
    }

    /* take over: on the row of the tab the user looks at; the same place gives it back */
    & .take {
      padding: 0 9px;
      font-size: 11px;
      &[hidden] { display: none; }
      &[on] {
        background: var(--geckobridge-agent-accent);
        color: var(--geckobridge-agent-foreground);
        &:hover { background: var(--geckobridge-agent-hover); }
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
      background: var(--geckobridge-agent-accent);
      color: var(--geckobridge-agent-foreground);

      &::before { display: none; }
      &:hover { background: var(--geckobridge-agent-hover); }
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

      &:focus { box-shadow: inset 0 0 0 1px rgba(var(--geckobridge-agent-rgb), 0.7); }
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
        background: rgba(var(--geckobridge-agent-rgb), 0.3);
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
        color: var(--island-text);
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
      border: 1px solid var(--island-line);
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
        &:hover { opacity: 1; background: var(--island-fill); }
        &[hidden] { display: none; }
      }
    }
    & .timeline[open] .tl-head {
      padding-bottom: 3px;
      border-bottom: 1px solid var(--island-line);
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
      &[status="running"] { background: rgba(var(--geckobridge-agent-rgb), 0.14); }
      &[status="error"] { background: rgba(248, 113, 113, 0.12); }
    }
    & .tl-dot {
      flex: none;
      width: 13px;
      text-align: center;
      font-size: 10.5px;
      font-weight: 700;
      &[status="running"] {
        color: var(--geckobridge-agent-accent);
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

    &:is([data-geckobridge-layout="corner"], [data-geckobridge-layout="sidebar"]) {
      left: auto;
      right: calc(100% - var(--_gb-panel-right) + var(--_gb-inset));
      bottom: calc(100% - var(--_gb-panel-bottom) + var(--_gb-inset));
      max-width: min(520px, var(--_gb-panel-width) - 2 * var(--_gb-inset));
      translate: none;
      transition: opacity 0.18s ease, transform 0.22s ease, visibility 0s;
      &[hidden] { scale: none; visibility: hidden; transition-delay: 0s, 0s, 0.22s; }
      & .row { flex: none; }
      & .body {
        display: block;
        overflow-y: auto;
        scrollbar-width: thin;
        overscroll-behavior: contain;
        overflow-wrap: anywhere;
      }
      & .preview canvas { max-width: 100%; }
      & .host { max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      & .buttons, & .card-footer, & .compose-footer { flex-wrap: wrap; gap: 6px; }
      & .choice { max-width: 100%; height: auto; min-height: 24px; white-space: normal; }
      &[state="picking"] .row { height: auto; padding-block: 8px; }
      &[state="picking"] .info { flex-direction: column; align-items: flex-start; }
      &[state="picking"] .action { white-space: normal; }
    }

    &[data-geckobridge-layout="corner"] {
      --_gb-inset: 14px;
      top: auto;
      flex-direction: column-reverse;
      max-height: calc(var(--_gb-panel-height) - 2 * var(--_gb-inset));
      &[hidden] { transform: translateY(10px); }
      &[state="working"] { width: ${PREVIEW_WIDTH + 12}px; }
      &[state="working"]:not([taken]) .body {
        max-height: 0;
        transition: max-height 0.24s ease-out;
      }
      &[state="working"][previewing]:not([taken]) .body { max-height: 520px; }
      & .body { border-radius: var(--geckobridge-radius, 17px) var(--geckobridge-radius, 17px) 0 0; }
      & :is(.detail, .review-host, .compose, .holdline), &[giving] .back-note { padding-top: 10px; }
      & .preview { padding-top: 6px; }
      & .preview button.popout { top: 14px; }
      & .detail, & .compose { padding-bottom: 4px; }
    }

    &[data-geckobridge-layout="sidebar"] {
      --_gb-inset: 12px;
      top: calc(var(--_gb-panel-top) + var(--_gb-inset));
      width: 376px;
      &[hidden] { transform: translateX(24px); }
      & .row {
        min-height: 42px;
        height: auto;
        flex-wrap: wrap;
        padding: 6px 10px;
        box-sizing: border-box;
        border-bottom: 1px solid var(--island-line);
      }
      & .info { flex: 1 1 120px; }
      & .body { padding: 12px; }
      & :is(.detail, .compose, .holdline, .preview, .review) { padding: 0; }
      & .message { max-height: none; }
      & .preview canvas { width: 100%; }
      & .timeline { width: 100%; max-width: none; margin: 0 0 10px; }
      &[previewing] .preview { margin-bottom: 10px; }
      & .tl-row { min-height: 26px; }
      & .tl-detail { white-space: normal; }
      &[state="working"] .timeline[has-steps] { display: flex; }
      &[state="working"] .holdline[hold] { display: flex; margin-bottom: 10px; }
      & :is(.tl-list, .element-notes, .steps) { max-height: none; }
      & .compose > textarea { height: 88px; }
      & .answer-note { height: 60px; }
      &[state="recording"] .detail { display: flex; }
    }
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
    50% { box-shadow: var(--island-shadow), inset 0 0 0 1px rgba(var(--geckobridge-agent-rgb), 0.6), 0 0 18px rgba(var(--geckobridge-agent-rgb), 0.45); }
  }
`;
