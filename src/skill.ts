import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { L } from "./i18n.ts";
import { PACKAGE_DIR, VERSION } from "./paths.ts";

const SKILL = "geckobridge";
// why: Before 0.5.0 the package was called zen-browser-mcp and installed its skill under this name.
const LEGACY_SKILL = "zen-browser";
const SOURCE = path.join(PACKAGE_DIR, "skills", SKILL);
const STAMP = ".installed";

export function skillTargets(home = os.homedir(), env = process.env) {
  const claude = env.CLAUDE_CONFIG_DIR || path.join(home, ".claude");
  const codex = env.CODEX_HOME || path.join(home, ".codex");
  return [
    { client: "Claude Code", present: fs.existsSync(claude), dir: path.join(claude, "skills", SKILL) },
    { client: "Codex", present: fs.existsSync(codex), dir: path.join(home, ".agents", "skills", SKILL) },
  ];
}

// why: The old copy sits next to the new one, so tests and custom targets never reach the real home.
const legacyOf = (targets: ReturnType<typeof skillTargets>) =>
  targets.map((t) => ({ ...t, dir: path.join(path.dirname(t.dir), LEGACY_SKILL) }));

const hashOf = (dir: string) =>
  createHash("sha256")
    .update(fs.readFileSync(path.join(dir, "SKILL.md")))
    .digest("hex");

const stamp = (dir: string) => fs.writeFileSync(path.join(dir, STAMP), `${hashOf(SOURCE)} ${VERSION}\n`);

function stampOf(dir: string) {
  try {
    const [hash, version = "0.0.0"] = fs.readFileSync(path.join(dir, STAMP), "utf8").trim().split(" ");
    return { hash, version };
  } catch {
    return null;
  }
}

export function compareVersions(a: string, b: string) {
  const [[core, pre], [otherCore, otherPre]] = [a.split("-", 2), b.split("-", 2)];
  const compare = (x = "", y = "") => x.localeCompare(y, "en", { numeric: true });
  return compare(core, otherCore) || Number(!pre) - Number(!otherPre) || compare(pre, otherPre);
}

function statusOf(dir: string): "missing" | "current" | "outdated" | "newer" | "edited" {
  if (!fs.existsSync(dir)) return "missing";
  let hash;
  try {
    hash = hashOf(dir);
  } catch {
    return "edited";
  }
  if (hash === hashOf(SOURCE)) return "current";
  const stamped = stampOf(dir);
  if (hash !== stamped?.hash) return "edited";
  // why: Servers of several versions can share one copy, and must not replace it in turns.
  return compareVersions(stamped.version, VERSION) > 0 ? "newer" : "outdated";
}

export function skillStatus(targets = skillTargets()) {
  return targets.filter((t) => t.present).map((t) => ({ ...t, status: statusOf(t.dir) }));
}

const isLink = (file: string) => fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink();

// why: Only a copy our installer stamped and nobody edited is ours to delete.
function legacyCopyUntouched(dir: string) {
  if (isLink(dir) || isLink(path.join(dir, "SKILL.md"))) return false;
  try {
    return stampOf(dir)?.hash === hashOf(dir);
  } catch {
    return false;
  }
}

export function legacySkillStatus(targets = skillTargets()) {
  return legacyOf(targets)
    .filter((t) => t.present && fs.existsSync(t.dir))
    .map((t) => ({ ...t, untouched: legacyCopyUntouched(t.dir) }));
}

// why: Two skills for the same tools would both load, and the old one names a server that is gone.
export function removeLegacySkills(targets = skillTargets()) {
  const removed: string[] = [];
  for (const { dir, untouched } of legacySkillStatus(targets)) {
    if (!untouched) continue;
    try {
      for (const name of ["SKILL.md", STAMP]) fs.rmSync(path.join(dir, name), { force: true });
      // why: Leave the folder when the user keeps their own files in it.
      if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
      removed.push(dir);
    } catch {
      // why: A folder we can't change must not stop the install.
    }
  }
  return removed;
}

const legacySkillNote = (dir: string) =>
  L(
    `✓ migration: removed the old zen-browser skill from ${dir} (replaced by ${SKILL})`,
    `✓ geçiş: eski zen-browser skill'i ${dir} klasöründen kaldırıldı (yerine ${SKILL} geldi)`,
  );

export function refreshSkills(targets = skillTargets()) {
  // why: Removing the old skill is only safe once the new one is in place.
  removeLegacySkills(
    skillStatus(targets).filter((t) => t.status === "current" || t.status === "outdated" || t.status === "newer"),
  );
  for (const { dir, status } of skillStatus(targets)) {
    const file = path.join(dir, "SKILL.md");
    if ((status !== "current" && status !== "outdated") || isLink(dir) || isLink(file)) continue;
    try {
      if (status === "outdated") {
        // why: A client may read the skill at any moment, and several servers can start together.
        const next = `${file}.${process.pid}`;
        fs.copyFileSync(path.join(SOURCE, "SKILL.md"), next);
        fs.renameSync(next, file);
      }
      const stamped = stampOf(dir);
      if (stamped?.hash !== hashOf(SOURCE) || compareVersions(stamped.version, VERSION) < 0) stamp(dir);
    } catch {
      // why: A copy that can't be written must not stop the server or the other copies.
    }
  }
}

export function skillCommand(action: string | undefined, targets = skillTargets()) {
  if (action !== "install" && action !== "uninstall") throw new Error("Usage: geckobridge skill install|uninstall");
  const found = targets.filter((t) => t.present);
  if (!found.length) {
    console.log(
      L(
        "Neither Claude Code nor Codex was found; nothing to do.",
        "Ne Claude Code ne Codex bulundu; yapılacak bir şey yok.",
      ),
    );
    return;
  }
  for (const { client, dir } of found) {
    if (action === "install") {
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      fs.cpSync(SOURCE, dir, { recursive: true });
      stamp(dir);
      console.log(L(`✓ ${client}: skill installed in ${dir}`, `✓ ${client}: skill ${dir} klasörüne kuruldu`));
    } else if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      console.log(L(`✓ ${client}: skill removed from ${dir}`, `✓ ${client}: skill ${dir} klasöründen kaldırıldı`));
    }
  }
  for (const dir of removeLegacySkills(found)) console.log(legacySkillNote(dir));
}
