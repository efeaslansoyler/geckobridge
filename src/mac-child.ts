import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isChildGeneration, MACOS_CHILD_FILES } from "../browser/MacChild.sys.mjs";
import { LEGACY_NAME, NAME } from "./paths.ts";

const childRootFor = (name: string) =>
  path.join(os.homedir(), "Library", "Application Support", name, "Extensions", "child");
export const childRoot = childRootFor(NAME);
export const legacyChildRoot = childRootFor(LEGACY_NAME);
export const childGenerations = (root: string, isGeneration = isChildGeneration) =>
  fs.lstatSync(root, { throwIfNoEntry: false })?.isDirectory()
    ? fs
        .readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && isGeneration(entry.name))
        .map((entry) => path.join(root, entry.name))
    : [];

const regular = (file: string) => fs.lstatSync(file, { throwIfNoEntry: false })?.isFile();

export function childActorStatus(source: string, version: string, root = childRoot) {
  const dirs = childGenerations(root);
  for (const dir of dirs) {
    if (
      ["actors", "vendor"].some((part) => !fs.lstatSync(path.join(dir, part), { throwIfNoEntry: false })?.isDirectory())
    )
      continue;
    const marker = path.join(dir, ".version");
    if (!regular(marker) || fs.readFileSync(marker, "utf8") !== version + "\n") continue;
    if (
      MACOS_CHILD_FILES.every((rel) => {
        const file = path.join(dir, rel);
        const src = path.join(source, rel);
        return regular(file) && regular(src) && fs.readFileSync(file).equals(fs.readFileSync(src));
      })
    )
      return "current";
  }
  return dirs.length ? "outdated" : "missing";
}

export function stageMacChild(source: string, version: string, root = childRoot) {
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  if (!fs.lstatSync(root).isDirectory()) throw new Error(`Invalid child directory: ${root}`);
  if (childActorStatus(source, version, root) === "current") return;
  const tmp = fs.mkdtempSync(path.join(root, ".tmp-"));
  try {
    for (const rel of MACOS_CHILD_FILES) {
      const src = path.join(source, rel);
      if (!regular(src)) throw new Error(`Invalid child module: ${src}`);
      const dest = path.join(tmp, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
    fs.writeFileSync(path.join(tmp, ".version"), version + "\n");
    fs.renameSync(tmp, path.join(root, NAME + "-" + randomUUID()));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
