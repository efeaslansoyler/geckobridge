import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { readConfig } from "../src/config-file.ts";
import { CONFIG_FILE } from "../src/paths.ts";
import { call } from "../src/zen.ts";
import { text } from "./support/bridge.ts";
import { islandControls } from "./support/island.ts";
import "./support/require-sandbox.ts";

assert.equal(CONFIG_FILE, path.join(process.env.XDG_RUNTIME_DIR!, "config", "geckobridge", "config.jsonc"));
const css = path.join(path.dirname(CONFIG_FILE), "user.css");
const originalStyle = fs.readFileSync(css);
const original = fs.readFileSync(CONFIG_FILE);
const { tabId } = JSON.parse(text(await call("tabs_create_mcp")));
const { chrome, move, point, page } = islandControls(tabId, tabId, 200);
const measure = () =>
  chrome(`
    const pip = win.document.getElementById("geckobridge-pip");
    const shot = island.querySelector(".shot");
    return {
      text: win.getComputedStyle(island).color,
      surface: win.getComputedStyle(island).backgroundColor,
      radius: win.getComputedStyle(island).borderTopLeftRadius,
      pipSurface: win.getComputedStyle(pip).backgroundColor,
      layout: island.getAttribute("data-geckobridge-layout"), hidden: island.hidden,
      panel: box(win.gBrowser.tabpanels).toJSON(), card: box(island).toJSON(),
      bar: box(island.querySelector(".main")).toJSON(), pip: box(pip).toJSON(),
      shot: shot && box(shot).toJSON(), folded: island.hasAttribute("folded"),
      overflow: [...island.querySelectorAll(".body, .review, .caption, .row, .steps")]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className)
    };`);
const menu = (layout: string) =>
  chrome(`
  h.prepareTabMenu(win, [tab]);
  win.document.querySelector('#geckobridge-context-give-layout [data-geckobridge-layout="${layout}"]').doCommand();
  return island.getAttribute("data-geckobridge-layout") === "${layout}";`);
const closeTo = (n: number, expected: number) => assert(Math.abs(n - expected) <= 1, `${n} vs ${expected}`);

try {
  await move(await page());
  assert(await menu("island"));
  await chrome(`
    if (win.gBrowser.selectedTab === tab) win.gBrowser.selectedTab = win.gBrowser.tabs.find(t => t !== tab);
    h.island.recording(tab.linkedBrowser, "Record", "Record a step");
    return h.pip.open(tab.linkedBrowser);`);
  await sleep(600);
  const initial = await measure();
  assert(initial.pip.width > 0 && !initial.hidden);
  closeTo(initial.card.top, initial.panel.top + 8);
  closeTo(initial.card.left + initial.card.width / 2, initial.panel.left + initial.panel.width / 2);

  fs.writeFileSync(
    css,
    `
    :root {
      --geckobridge-surface: #112233;
      --geckobridge-radius: 6px;
      --geckobridge-fill: rgb(34 51 68);
      --geckobridge-unknown: ignored;
    }
    #geckobridge-island { display: none !important; }
    :root { --outside-demo: invalid; }`,
  );
  await sleep(2500);
  const themed = await measure();
  assert.equal(themed.surface, "rgb(17, 34, 51)");
  assert.equal(themed.radius, "6px");
  assert.equal(themed.pipSurface, themed.surface);
  assert(themed.card.width > 0);
  assert(
    await chrome(`
    return !win.getComputedStyle(win.document.documentElement).getPropertyValue("--outside-demo") &&
      !win.getComputedStyle(island).getPropertyValue("--geckobridge-unknown");`),
  );

  const custom =
    "// Keep this comment\r\n" +
    JSON.stringify({ ...readConfig(), ui: { layout: "corner" } }, null, "\t").replaceAll("\n", "\r\n");
  fs.writeFileSync(CONFIG_FILE, custom);
  await sleep(2500);
  const corner = await measure();
  assert.equal(corner.layout, "corner");
  assert.equal(corner.surface, themed.surface);
  closeTo(corner.card.right, corner.panel.right - 14);
  closeTo(corner.bar.bottom, corner.panel.bottom - 14);
  closeTo(corner.pip.bottom, corner.card.top - 10);
  await chrome('h.island.recordingProgress("1 step"); return true;');
  await sleep(300);
  const compact = await measure();
  assert(compact.card.height < corner.card.height);
  closeTo(compact.bar.bottom, corner.bar.bottom);
  closeTo(compact.pip.bottom, compact.card.top - 10);
  await move(await point(".main .action"));
  await sleep(350);
  const hover = await measure();
  assert(hover.card.height > compact.card.height);
  closeTo(hover.bar.bottom, compact.bar.bottom);
  closeTo(hover.pip.bottom, hover.card.top - 10);
  await move(await page());

  await chrome(`
    const model = new h.ReviewModel({ name: "Layout fixture", L: h.L,
      steps: Array.from({length: 20}, () => ({action: "click", target: {name: "Example"}})) });
    h.island.review(tab.linkedBrowser, "Review", model);
    island.querySelector(".review input.name").value = "Unsent";
    island.querySelector(".review-fold").click();
    return true;`);
  assert(await menu("sidebar"));
  assert.equal(readConfig().ui.layout, "sidebar");
  assert.equal(fs.readFileSync(CONFIG_FILE, "utf8"), custom.replace('"layout": "corner"', '"layout": "sidebar"'));
  const sidebar = await measure();
  assert(sidebar.folded);
  assert.equal(sidebar.surface, themed.surface);
  assert.equal(
    await chrome(
      'return JSON.stringify(win.getComputedStyle(island.querySelector(".review input.name")).backgroundColor);',
    ),
    "rgb(34, 51, 68)",
  );
  closeTo(sidebar.card.top, sidebar.panel.top + 12);
  closeTo(sidebar.card.right, sidebar.panel.right - 12);
  closeTo(sidebar.card.bottom, sidebar.panel.bottom - 12);
  closeTo(sidebar.pip.right, sidebar.card.left - 12);
  assert(
    await chrome(`
    island.querySelector(".review-fold").click();
    return island.querySelector(".review input.name").value === "Unsent";`),
  );
  assert.deepEqual((await measure()).overflow, []);
  await chrome('island.querySelector(".review .footer button").click(); return true;');
  const play = await measure();
  assert.deepEqual(play.overflow, []);
  assert(play.shot.width > 0 && play.shot.width < sidebar.card.width);
  closeTo(play.shot.height, (play.shot.width * 290) / 500);
  fs.writeFileSync(
    css,
    ':root { --geckobridge-surface: url("invalid"); --geckobridge-radius: 100px; --geckobridge-text: #abc; }',
  );
  await sleep(2500);
  const invalid = await measure();
  assert.equal(invalid.surface, initial.surface);
  assert.equal(invalid.radius, initial.radius);
  assert.equal(invalid.text, "rgb(170, 187, 204)");
  fs.unlinkSync(css);
  await sleep(2500);
  assert.equal((await measure()).text, initial.text);
  await chrome("h.island.askEnded(); return true;");
  await sleep(500);
  const restored = await measure();
  assert(restored.hidden);
  closeTo(restored.pip.right, initial.pip.right);
  closeTo(restored.pip.bottom, initial.pip.bottom);
  console.log(
    "✓ Live theme and layout edits, menu persistence, anchored controls, review playback and pop-out clearance",
  );
} finally {
  fs.writeFileSync(css, originalStyle);
  fs.writeFileSync(CONFIG_FILE, original);
  await chrome("h.pip.close(); h.island.askEnded(); h.readConfig(); return true;").finally(() =>
    call("tabs_close_mcp", { tabId }),
  );
}
