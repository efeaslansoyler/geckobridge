// why: Substitute Gecko APIs at the VM boundary so tests still execute the actual actor and helpers.
import fs from "node:fs";
import vm from "node:vm";

const browser = new URL("../../browser/", import.meta.url);
const modules = new Map();
for (const name of ["Agent", "InputMotion", "Cancellation", "ReactInspect"]) {
  modules.set(`${name}.sys.mjs`, await import(new URL(`${name}.sys.mjs`, browser)));
}
for (const name of fs.readdirSync(new URL("actors/", browser))) {
  if (name.endsWith(".sys.mjs") && !name.startsWith("GeckoBridge"))
    modules.set(name, await import(new URL(`actors/${name}`, browser)));
}
const source = fs
  .readFileSync(new URL("actors/GeckoBridgeChild.sys.mjs", browser), "utf8")
  .replaceAll("import.meta.url", JSON.stringify("file:///browser/actors/GeckoBridgeChild.sys.mjs"))
  .replace("export class GeckoBridgeChild", "globalThis.Actor = class GeckoBridgeChild");

export function loadActor(globals = {}, { timers = { setTimeout, clearTimeout } } = {}) {
  const context = vm.createContext({
    JSWindowActorChild: class {},
    URL,
    WeakRef,
    Services: { locale: { appLocaleAsBCP47: "en" } },
    ...globals,
    ChromeUtils: {
      importESModule(url) {
        if (url.includes("/Timer.sys.mjs")) return timers;
        const name = new URL(url).pathname.split("/").pop();
        if (!modules.has(name)) throw new Error(`unexpected import ${url}`);
        return modules.get(name);
      },
    },
  });
  vm.runInContext(source, context);
  return context.Actor;
}
