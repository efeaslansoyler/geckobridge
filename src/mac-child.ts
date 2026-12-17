import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isChildGeneration, MACOS_CHILD_FILES } from "../browser/MacChild.sys.mjs";
import { NAME } from "./paths.ts";

export const childRoot = path.join(os.homedir(), "Library", "Application Support", NAME, "Extensions", "child");
const generations = (root: string) =>
  fs.lstatSync(root, { throwIfNoEntry: false })?.isDirectory()
    ? fs
        .readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && isChildGeneration(entry.name))
        .map((entry) => path.join(root, entry.name))
    : [];

const regular = (file: string) => fs.lstatSync(file, { throwIfNoEntry: false })?.isFile();

export function childActorStatus(source: string, version: string, root = childRoot) {
  const dirs = generations(root);
  for (const dir of dirs) {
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

export function removeMacChildren(root = childRoot) {
  for (const dir of generations(root)) {
    if (regular(path.join(dir, ".version"))) fs.rmSync(dir, { recursive: true });
  }
  if (fs.lstatSync(root, { throwIfNoEntry: false })?.isDirectory() && !fs.readdirSync(root).length) fs.rmdirSync(root);
}
