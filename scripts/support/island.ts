import { chrome as evaluate } from "./bridge.ts";

export function islandControls(tabId: number, other: number, pageY: number) {
  const chrome = (code: string) =>
    evaluate(`(async () => {
    const tab = h.findTab(${tabId}), win = (tab ?? h.findTab(${other})).ownerDocument.defaultView;
    const island = win.document.getElementById("geckobridge-island");
    const box = (el) => el.getBoundingClientRect();
    const shown = (cls) => [...island.querySelectorAll(cls)].some((el) => el.checkVisibility({ visibilityProperty: true }) && box(el).height > 0);
    const mouse = (type, x, y) =>
      win.synthesizeMouseEvent(type, x, y, { button: 0, buttons: type === "mousedown" ? 1 : 0, clickCount: type === "mousemove" ? 0 : 1 });
    const click = (x, y) => { mouse("mousemove", x, y); mouse("mousedown", x, y); mouse("mouseup", x, y); };
    const middle = (el) => [box(el).left + box(el).width / 2, box(el).top + box(el).height / 2];
    ${code}
  })()`);
  const select = (id: number) =>
    chrome(
      `win.gBrowser.selectedTab = h.findTab(${id}); Services.focus.activeWindow !== win && win.focus(); return true;`,
    );
  const point = (selector: string) => chrome(`return middle(island.querySelector(${JSON.stringify(selector)}));`);
  const move = ([x, y]: number[]) => chrome(`mouse("mousemove", ${x}, ${y}); return true;`);
  const press = ([x, y]: number[]) => chrome(`click(${x}, ${y}); return true;`);
  const page = () => chrome(`const r = box(win.gBrowser.tabpanels); return [r.left + 200, r.top + ${pageY}];`);
  return { chrome, select, point, move, press, page };
}
