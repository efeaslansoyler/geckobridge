// why: Bridge modules load their siblings through ChromeUtils, which Node lacks, so tests resolve them by file name.
const browser = new URL("../../browser/", import.meta.url);
const modules = new Map();

export function importESModule(url) {
  const name = new URL(url).pathname.split("/").pop();
  if (!modules.has(name)) throw new Error(`unexpected import ${url}`);
  return modules.get(name);
}

// why: Modules read their siblings while they are evaluated, so each one is listed after the ones it loads.
const original = globalThis.ChromeUtils;
globalThis.ChromeUtils = { importESModule };
for (const name of ["Agent", "RecordingReview", "IslandStyle", "IslandView"])
  modules.set(`${name}.sys.mjs`, await import(new URL(`${name}.sys.mjs`, browser)));
globalThis.ChromeUtils = original;
