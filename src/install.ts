// why: Keep any existing autoconfig and append only the bridge's marked block.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MACOS_CHILD_FILES } from "../browser/MacChild.sys.mjs";
import { type Browser, browserAt, findBrowsers, unsupportedInstalls } from "./browsers.ts";
import { assertRootChain, removeFiles, writeFiles } from "./elevated-files.ts";
import { childGenerations, childRoot, legacyChildRoot, stageMacChild } from "./mac-child.ts";
import { installConfig } from "./config-file.ts";
import { type CommandRunner, type ExpectedLoaderFiles, inspectQuarantine, macBundleRoot } from "./mac-signing.ts";
import { L } from "./i18n.ts";
import { DATA_DIR, IS_WINDOWS, LEGACY_NAME, NAME, PACKAGE, PACKAGE_DIR, SERVER_NAME, VERSION } from "./paths.ts";
import { compareVersions } from "./skill.ts";
import { call } from "./zen.ts";

const BEGIN = `// BEGIN ${NAME}`;
const END = `// END ${NAME}`;
// why: Recognize loaders added by hand without our markers.
const UNMARKED = "resource://geckobridge/main.js";
// why: Before 0.5.0 the loader had another name, and two bridges in one browser would fight over its windows.
const LEGACY_BEGIN = `// BEGIN ${LEGACY_NAME}`;
const LEGACY_END = `// END ${LEGACY_NAME}`;
const LEGACY_UNMARKED = "resource://zenmcp/main.js";
const LEGACY_MAC_CHILD_FILES = [
  "actors/ZenMcpChild.sys.mjs",
  "actors/PageReader.sys.mjs",
  "actors/ElementInfo.sys.mjs",
  "actors/Overlays.sys.mjs",
  "actors/Picker.sys.mjs",
  "actors/Recorder.sys.mjs",
  "actors/WebVitals.sys.mjs",
  "actors/InputDriver.sys.mjs",
  "Agent.sys.mjs",
  "InputMotion.sys.mjs",
  "Cancellation.sys.mjs",
  "ReactInspect.sys.mjs",
  "vendor/axe.min.js",
];

// why: Resolve loader paths at browser startup so they match the current OS and XDG environment.
function loaderBlock() {
  return `${BEGIN}: loads ${PACKAGE} (browser bridge for AI agents). Remove with \`${PACKAGE} uninstall\`.
try {
  const { classes: Cc, interfaces: Ci } = Components;
  let dir;
  if (Services.appinfo.OS === "WINNT") {
    const xdg = Services.env.get("XDG_DATA_HOME");
    if (xdg) {
      dir = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      dir.initWithPath(xdg);
      dir.append("${NAME}");
    } else {
      const base = Services.env.get("LOCALAPPDATA");
      if (base) {
        dir = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
        dir.initWithPath(base);
      } else {
        dir = Services.dirsvc.get("LocalAppData", Ci.nsIFile);
      }
      dir.append("${NAME}");
      dir.append("data");
    }
  } else {
    dir = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
    dir.initWithPath((Services.env.get("XDG_DATA_HOME") || Services.env.get("HOME") + "/.local/share") + "/${NAME}");
  }
  if (dir.exists()) {
    // the content sandbox sees the real path, not a symlink
    dir.normalize();
    // loadSubScript rejects file:// URIs, so map the folder to resource://
    Services.io.getProtocolHandler("resource").QueryInterface(Ci.nsIResProtocolHandler)
      .setSubstitution("geckobridge", Services.io.newFileURI(dir));
    Services.scriptloader.loadSubScript("resource://geckobridge/main.js", { geckoBridgeDir: dir.path, geckoBridgeName: "${NAME}" });
  }
} catch (e) {
  Components.utils.reportError(e);
}
${END}
`;
}

type Plan = { writes: { file: string; content: string }[]; status: "new" | "append" | "update" | "legacy" };

const PREF = (name: string) => new RegExp(`pref\\(\\s*["']${name.replace(/\./g, "\\.")}["']\\s*,\\s*([^)]+)\\)`);

function existingAutoconfig(dir: string) {
  const prefsDir = path.join(dir, "defaults", "pref");
  let files: string[] = [];
  try {
    files = fs.readdirSync(prefsDir).filter((f) => f.endsWith(".js"));
  } catch {}
  for (const f of files) {
    const text = fs.readFileSync(path.join(prefsDir, f), "utf8");
    const filename = PREF("general.config.filename")
      .exec(text)?.[1]
      ?.trim()
      .replace(/^["']|["']$/g, "");
    if (!filename) continue;
    // why: The installer may write this file with sudo, so it must stay inside the browser folder.
    if (filename !== path.basename(filename) || filename === "..")
      throw new Error(
        L(
          `The existing autoconfig name (${filename}) points outside ${dir}; add the loader by hand.`,
          `Mevcut autoconfig adı (${filename}) ${dir} dışını gösteriyor; yükleyiciyi elle ekle.`,
        ),
      );
    return {
      cfg: path.join(dir, filename),
      prefs: path.join(prefsDir, f),
      obscure: PREF("general.config.obscure_value").exec(text)?.[1]?.trim(),
      sandbox: PREF("general.config.sandbox_enabled").exec(text)?.[1]?.trim(),
    };
  }
  return null;
}

export function loaderStatus(dir: string): "installed" | "legacy" | "missing" {
  let text: string;
  try {
    const existing = existingAutoconfig(dir);
    if (!existing) return "missing";
    text = fs.readFileSync(existing.cfg, "utf8");
  } catch {
    return "missing";
  }
  if (text.includes(BEGIN)) return "installed";
  return text.includes(UNMARKED) ? "legacy" : "missing";
}

export function loaderBundleFiles(dir: string): ExpectedLoaderFiles {
  let existing: ReturnType<typeof existingAutoconfig>;
  try {
    existing = existingAutoconfig(dir);
  } catch {
    return { owned: [], custom: [] };
  }
  if (!existing) return { owned: [], custom: [] };
  const status = loaderStatus(dir);
  if (status === "missing") return { owned: [], custom: [] };
  const owned: string[] = [];
  const custom: string[] = [];
  const ownCfg = path.join(dir, `${NAME}.cfg`);
  const ownPrefs = path.join(dir, "defaults", "pref", `${NAME}-prefs.js`);
  const cfgRel = path.posix.join("Contents", "Resources", path.basename(existing.cfg));
  const prefsRel = path.posix.join("Contents", "Resources", "defaults", "pref", path.basename(existing.prefs));
  if (status === "installed" && existing.cfg === ownCfg) owned.push(cfgRel);
  else custom.push(cfgRel);
  if (status === "installed" && existing.prefs === ownPrefs) owned.push(prefsRel);
  else custom.push(prefsRel);
  return { owned, custom };
}

export function filterQuarantinedBrowsers(
  browsers: Browser[],
  options: { explicit: boolean; run?: CommandRunner } = { explicit: false },
): { ready: Browser[]; skipped: { browser: Browser; bundle: string }[] } {
  const ready: Browser[] = [];
  const skipped: { browser: Browser; bundle: string }[] = [];
  for (const browser of browsers) {
    // why: Only block fresh loader writes; already-loaded bundles should still accept updates.
    if (loaderStatus(browser.dir) !== "missing") {
      ready.push(browser);
      continue;
    }
    const bundle = macBundleRoot(browser.dir);
    if (bundle && inspectQuarantine(bundle, options.run).status === "pending") skipped.push({ browser, bundle });
    else ready.push(browser);
  }
  if (skipped.length && (options.explicit || !ready.length)) {
    const targets = skipped.map(({ browser, bundle }) => `${browser.name} (${bundle})`).join(", ");
    throw new Error(
      L(
        `${targets} appears to await first Gatekeeper approval. Open it once from Finder, quit it, and run \`${PACKAGE} install\` again.`,
        `${targets} ilk Gatekeeper onayını bekliyor görünüyor. Finder'dan bir kez açıp kapatın ve \`${PACKAGE} install\` komutunu tekrar çalıştırın.`,
      ),
    );
  }
  return { ready, skipped };
}

type LegacyLoader = { remove: string[]; writes: { file: string; content: string }[]; custom: string[] };

// why: Every autoconfig file a prefs file points to may carry the old block, not only the first one.
function autoconfigFiles(dir: string) {
  const prefsDir = path.join(dir, "defaults", "pref");
  const found = new Map<string, string>();
  let names: string[] = [];
  try {
    names = fs.readdirSync(prefsDir).filter((f) => f.endsWith(".js"));
  } catch {}
  for (const name of names) {
    try {
      const filename = PREF("general.config.filename")
        .exec(fs.readFileSync(path.join(prefsDir, name), "utf8"))?.[1]
        ?.trim()
        .replace(/^["']|["']$/g, "");
      if (filename && filename === path.basename(filename) && filename !== "..")
        found.set(path.join(dir, filename), path.join(prefsDir, name));
    } catch {}
  }
  const own = path.join(dir, `${LEGACY_NAME}.cfg`);
  if (!found.has(own) && fs.existsSync(own)) found.set(own, path.join(prefsDir, `${LEGACY_NAME}-prefs.js`));
  return found;
}

export function legacyLoader(dir: string): LegacyLoader {
  const plan: LegacyLoader = { remove: [], writes: [], custom: [] };
  for (const [cfg, prefs] of autoconfigFiles(dir)) {
    let text: string;
    try {
      text = fs.readFileSync(cfg, "utf8");
    } catch {
      continue;
    }
    const start = text.indexOf(LEGACY_BEGIN);
    const end = text.indexOf(LEGACY_END, start);
    if (start < 0 || end < 0) {
      if (text.includes(LEGACY_UNMARKED)) plan.custom.push(cfg);
      continue;
    }
    const after = end + LEGACY_END.length + 1;
    const alone =
      cfg === path.join(dir, `${LEGACY_NAME}.cfg`) &&
      text.slice(0, start).trim() === `// ${LEGACY_NAME} autoconfig (the first line is skipped)` &&
      !text.slice(after).trim();
    if (alone) {
      plan.remove.push(cfg);
      if (
        fs.existsSync(prefs) &&
        fs.readFileSync(prefs, "utf8").startsWith(`// ${LEGACY_NAME}: loads ${LEGACY_NAME}.cfg`)
      )
        plan.remove.push(prefs);
    } else plan.writes.push({ file: cfg, content: text.slice(0, start).replace(/\n+$/, "\n") + text.slice(after) });
  }
  return plan;
}

export const hasLegacyLoader = (dir: string) => {
  const { remove, writes, custom } = legacyLoader(dir);
  return !!(remove.length || writes.length || custom.length);
};

function removeLegacyLoader(browser: Browser, strict = true) {
  const plan = legacyLoader(browser.dir);
  if (strict && plan.custom.length)
    throw new Error(
      L(
        `${plan.custom.join(", ")} loads the old ${LEGACY_NAME} bridge through a hand-written block (${LEGACY_UNMARKED}). Remove that block, then run ${PACKAGE} install again: two bridges in one browser would conflict.`,
        `${plan.custom.join(", ")} eski ${LEGACY_NAME} köprüsünü elle yazılmış bir blokla (${LEGACY_UNMARKED}) yüklüyor. O bloğu kaldırıp ${PACKAGE} install komutunu yeniden çalıştır: aynı tarayıcıda iki köprü çakışır.`,
      ),
    );
  if (process.platform === "darwin")
    removeChildFiles(path.join(browser.dir, LEGACY_NAME + "-child"), LEGACY_MAC_CHILD_FILES);
  if (!plan.remove.length && !plan.writes.length) return;
  removeFiles(browser.dir, plan.remove);
  writeFiles(browser.dir, plan.writes);
  console.log(
    L(
      `✓ ${browser.name}: migration: removed the old ${LEGACY_NAME} loader (replaced by ${NAME})`,
      `✓ ${browser.name}: geçiş: eski ${LEGACY_NAME} yükleyicisi kaldırıldı (yerine ${NAME} geldi)`,
    ),
  );
}

function planInstall(dir: string): Plan {
  const existing = existingAutoconfig(dir);
  const block = loaderBlock();
  if (!existing) {
    return {
      status: "new",
      writes: [
        {
          file: path.join(dir, "defaults", "pref", `${NAME}-prefs.js`),
          content: `// ${NAME}: loads ${NAME}.cfg (autoconfig). Remove with \`${PACKAGE} uninstall\`.\npref("general.config.filename", "${NAME}.cfg");\npref("general.config.obscure_value", 0);\npref("general.config.sandbox_enabled", false);\n`,
        },
        // why: Gecko skips the first line of an autoconfig file.
        { file: path.join(dir, `${NAME}.cfg`), content: `// ${NAME} autoconfig (the first line is skipped)\n${block}` },
      ],
    };
  }
  if (existing.obscure !== "0") {
    throw new Error(
      L(
        `The existing autoconfig (${existing.cfg}) is obfuscated (general.config.obscure_value is not 0); add the loader by hand.`,
        `Mevcut autoconfig (${existing.cfg}) şifreli (general.config.obscure_value 0 değil); yükleyiciyi elle ekle.`,
      ),
    );
  }
  if (existing.sandbox !== "false") {
    throw new Error(
      L(
        `The existing autoconfig runs sandboxed (general.config.sandbox_enabled is not false), so ${PACKAGE} can't load from it.`,
        `Mevcut autoconfig sandbox'ta çalışıyor (general.config.sandbox_enabled false değil); ${PACKAGE} oradan yüklenemez.`,
      ),
    );
  }
  let text = "// autoconfig (the first line is skipped)\n";
  try {
    text = fs.readFileSync(existing.cfg, "utf8");
  } catch {}
  if (text.includes(BEGIN)) {
    const start = text.indexOf(BEGIN);
    const end = text.indexOf(END, start);
    const after = end < 0 ? text.length : end + END.length + 1;
    return {
      status: "update",
      writes: [{ file: existing.cfg, content: text.slice(0, start) + block + text.slice(after) }],
    };
  }
  if (text.includes(UNMARKED)) return { status: "legacy", writes: [] };
  return { status: "append", writes: [{ file: existing.cfg, content: text.replace(/\n*$/, "\n\n") + block }] };
}

function planUninstall(dir: string): string[] | { file: string; content: string }[] {
  const existing = existingAutoconfig(dir);
  if (!existing || !fs.existsSync(existing.cfg)) return [];
  const text = fs.readFileSync(existing.cfg, "utf8");
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END, start);
  if (start < 0 || end < 0) return [];
  const after = end + END.length + 1;
  const prefs = path.join(dir, "defaults", "pref", `${NAME}-prefs.js`);
  if (
    existing.cfg === path.join(dir, `${NAME}.cfg`) &&
    fs.existsSync(prefs) &&
    fs.readFileSync(prefs, "utf8").startsWith(`// ${NAME}: loads ${NAME}.cfg`) &&
    text.slice(0, start).trim() === `// ${NAME} autoconfig (the first line is skipped)` &&
    !text.slice(after).trim()
  )
    return [prefs, existing.cfg];
  return [{ file: existing.cfg, content: text.slice(0, start).replace(/\n+$/, "\n") + text.slice(after) }];
}

// why: A symlinked data directory is a live development checkout and must not be replaced.
const isDevLink = () => {
  try {
    return fs.lstatSync(DATA_DIR).isSymbolicLink();
  } catch {
    return false;
  }
};

export function installedVersion(): string | null {
  if (isDevLink()) return "dev";
  try {
    return fs.readFileSync(path.join(DATA_DIR, ".version"), "utf8").trim();
  } catch {
    return null;
  }
}

function copyBrowserFiles(expected?: string) {
  if (isDevLink()) return;
  fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
  const tmp = fs.mkdtempSync(`${DATA_DIR}.new-`);
  const next = path.join(tmp, "next");
  const old = path.join(tmp, "old");
  try {
    fs.cpSync(path.join(PACKAGE_DIR, "browser"), next, { recursive: true });
    fs.writeFileSync(path.join(next, ".version"), VERSION + "\n");
    if (process.platform === "darwin") stageMacChild(next, VERSION);
    if (expected || fs.existsSync(DATA_DIR)) fs.renameSync(DATA_DIR, old);
    try {
      // why: Another server may have upgraded the installation while we staged this copy.
      if (expected && fs.readFileSync(path.join(old, ".version"), "utf8").trim() !== expected) {
        fs.renameSync(old, DATA_DIR);
        return;
      }
      fs.renameSync(next, DATA_DIR);
    } catch (error) {
      if (!fs.existsSync(DATA_DIR) && fs.existsSync(old)) fs.renameSync(old, DATA_DIR);
      throw error;
    }
  } finally {
    if (fs.existsSync(DATA_DIR) || !fs.existsSync(old)) fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// why: MCP startup can activate newer package files without modifying the privileged loader.
// why: A browser that kept running while another one triggered the copy still runs the old files.
export async function syncBrowserFiles({
  installed = installedVersion(),
  copy = copyBrowserFiles,
  request = call,
} = {}) {
  if (!installed || installed === "dev") return;
  if (compareVersions(installed, VERSION) > 0) return;
  if (installed !== VERSION) copy(installed);
  // why: Older bridges ignore sync and would cancel all calls on a direct reload.
  await request("ping", { sync: VERSION }, 2_000).catch(() => {});
}

export function updateNotice(info: {
  version?: string;
  onDisk?: string;
  updatePending?: boolean;
  startError?: string;
}) {
  const { version, onDisk } = info;
  if (!version || !onDisk || onDisk === "?" || onDisk === "dev") return;
  if (version === onDisk) {
    if (compareVersions(onDisk, VERSION) > 0)
      return `Browser bridge ${version} is newer than MCP server ${VERSION}. Reconnect with the matching package. For an intentional downgrade, ask the user to run ${PACKAGE} install.`;
    return;
  }
  const versions = `Browser bridge ${version}, installed files ${onDisk}.`;
  if (info.startError)
    return `${versions} Reload failed. The previous bridge is running. Ask the user to check ${PACKAGE} doctor before retrying.`;
  if (info.updatePending)
    return `${versions} Update pending until browser operations finish. Do not repeat actions without checking the tab.`;
  return `${versions} Reconnect the MCP client to request a safe reload.`;
}

function chooseBrowsers(args: string[]): Browser[] {
  const flag = args.indexOf("--browser");
  if (flag >= 0) {
    const dir = args[flag + 1];
    const browser = dir && browserAt(path.resolve(dir.replace(/^~/, os.homedir())));
    if (!browser)
      throw new Error(
        L(
          `No Firefox-based browser installation at ${dir} (application.ini not found).`,
          `${dir} bir Firefox tabanlı tarayıcı kurulumu değil (application.ini yok).`,
        ),
      );
    return [browser];
  }
  const found = findBrowsers();
  if (!found.length) {
    const flatpak = unsupportedInstalls();
    throw new Error(
      L(
        "No supported browser installation found. Pass its folder with --browser <dir> (the one containing application.ini).",
        "Desteklenen bir tarayıcı kurulumu bulunamadı. Klasörünü --browser <klasör> ile ver (application.ini'nin olduğu klasör).",
      ) +
        (flatpak.length
          ? "\n" +
            L(
              `Flatpak/Snap installations can't be supported (read-only): ${flatpak.join(", ")}`,
              `Flatpak/Snap kurulumları desteklenemiyor (salt okunur): ${flatpak.join(", ")}`,
            )
          : ""),
    );
  }
  return found;
}

export async function install(args: string[]) {
  const explicit = args.includes("--browser");
  let browsers = chooseBrowsers(args);
  if (process.platform === "darwin") {
    const filtered = filterQuarantinedBrowsers(browsers, { explicit });
    for (const { browser, bundle } of filtered.skipped) {
      console.log(
        `⚠ ${browser.name}: ${L(
          `skipped — ${bundle} appears to await first Gatekeeper approval; open it once from Finder, quit it, and run \`${PACKAGE} install\` again`,
          `atlandı — ${bundle} ilk Gatekeeper onayını bekliyor görünüyor; Finder'dan bir kez açıp kapatın ve \`${PACKAGE} install\` komutunu tekrar çalıştırın`,
        )}`,
      );
    }
    browsers = filtered.ready;
  }
  for (const browser of browsers) {
    removeLegacyLoader(browser);
    const plan = planInstall(browser.dir);
    writeFiles(browser.dir, plan.writes);
    const what = {
      new: L("added an autoconfig loader", "autoconfig yükleyicisi eklendi"),
      append: L("added a block to the existing autoconfig", "mevcut autoconfig'e blok eklendi"),
      update: L("updated the loader block", "yükleyici bloğu güncellendi"),
      legacy: L(
        "already loaded by a custom block, left as is",
        "zaten elle eklenmiş bir blokla yükleniyor, dokunulmadı",
      ),
    }[plan.status];
    console.log(`✓ ${browser.name}: ${what}`);
  }
  installConfig();
  if (isDevLink()) {
    if (process.platform === "darwin") stageMacChild(DATA_DIR, "dev");
    console.log(
      L(
        `✓ ${DATA_DIR} is a symlink (development setup), not touched`,
        `✓ ${DATA_DIR} bir bağ (geliştirme kurulumu), dokunulmadı`,
      ),
    );
  } else {
    copyBrowserFiles();
    console.log(L(`✓ browser files copied to ${DATA_DIR}`, `✓ tarayıcı dosyaları ${DATA_DIR} klasörüne kopyalandı`));
  }
  if (process.platform === "darwin" && removeLegacyMacChildren())
    console.log(
      L(
        `✓ migration: removed the old ${LEGACY_NAME} content actor files`,
        `✓ geçiş: eski ${LEGACY_NAME} içerik aktör dosyaları kaldırıldı`,
      ),
    );
  if (browsers.length > 1)
    console.log(`Choose a browser with: ${PACKAGE} config browser <name|dir> [--profile <name>]`);
  console.log(
    L(
      `
Next:
  1. Restart the browser (the loader runs at startup).
  2. Add the MCP server to your client:
       claude mcp add --scope user ${SERVER_NAME} -- ${PACKAGE}
       codex mcp add ${SERVER_NAME} -- ${PACKAGE}
  3. Optional, to send page elements from the browser to Claude Code (channels, research preview):
       claude --dangerously-load-development-channels server:${SERVER_NAME}
Check everything with: ${PACKAGE} doctor`,
      `
Sırada:
  1. Tarayıcıyı yeniden başlat (yükleyici açılışta çalışır).
  2. MCP sunucusunu istemcine ekle:
       claude mcp add --scope user ${SERVER_NAME} -- ${PACKAGE}
       codex mcp add ${SERVER_NAME} -- ${PACKAGE}
  3. İsteğe bağlı, tarayıcıdan öğe seçip Claude Code'a göndermek için (channels, araştırma önizlemesi):
       claude --dangerously-load-development-channels server:${SERVER_NAME}
Hepsini kontrol etmek için: ${PACKAGE} doctor`,
    ),
  );
}

function removeChildFiles(root: string, manifest = MACOS_CHILD_FILES) {
  if (!fs.lstatSync(root, { throwIfNoEntry: false })?.isDirectory()) return;
  const marker = path.join(root, ".version");
  if (!fs.lstatSync(marker, { throwIfNoEntry: false })?.isFile()) return;
  const files = manifest
    .map((rel) => path.join(root, rel))
    .filter(
      (file) =>
        fs.lstatSync(path.dirname(file), { throwIfNoEntry: false })?.isDirectory() &&
        fs.lstatSync(file, { throwIfNoEntry: false })?.isFile(),
    );

  removeFiles(root, [...files, marker]);
  for (const folder of [path.join(root, "actors"), path.join(root, "vendor"), root]) {
    if (!fs.lstatSync(folder, { throwIfNoEntry: false })?.isDirectory() || fs.readdirSync(folder).length) continue;
    try {
      fs.rmdirSync(folder);
    } catch (error) {
      if (!["EACCES", "EPERM"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
      assertRootChain(folder);
      if (spawnSync("sudo", ["rmdir", folder], { stdio: "inherit" }).status !== 0) throw error;
    }
  }
}

export function removeMacChildren(root = childRoot) {
  for (const dir of childGenerations(root)) removeChildFiles(dir);
  if (fs.lstatSync(root, { throwIfNoEntry: false })?.isDirectory() && !fs.readdirSync(root).length) fs.rmdirSync(root);
}

const legacyGeneration = (name: string) => new RegExp(`^${LEGACY_NAME}-[a-f0-9-]{36}$`).test(name);

export const hasLegacyMacChildren = (root = legacyChildRoot) => childGenerations(root, legacyGeneration).length > 0;

export function removeLegacyMacChildren(root = legacyChildRoot) {
  const dirs = childGenerations(root, legacyGeneration);
  for (const dir of dirs) removeChildFiles(dir, LEGACY_MAC_CHILD_FILES);
  for (const folder of [root, path.dirname(root), path.dirname(path.dirname(root))]) {
    if (!fs.lstatSync(folder, { throwIfNoEntry: false })?.isDirectory() || fs.readdirSync(folder).length) break;
    fs.rmdirSync(folder);
  }
  return dirs.length > 0;
}

export async function uninstall(args: string[]) {
  const browsers = args.includes("--browser") ? chooseBrowsers(args) : findBrowsers();
  for (const browser of browsers) {
    removeLegacyLoader(browser, false);
    const plan = planUninstall(browser.dir);
    if (!plan.length) continue;
    if (process.platform === "darwin") removeChildFiles(path.join(browser.dir, NAME + "-child"));
    if (typeof plan[0] === "string") removeFiles(browser.dir, plan as string[]);
    else writeFiles(browser.dir, plan as { file: string; content: string }[]);
    console.log(L(`✓ ${browser.name}: loader removed`, `✓ ${browser.name}: yükleyici kaldırıldı`));
  }
  if (process.platform === "darwin") {
    removeMacChildren();
    removeLegacyMacChildren();
  }
  if (
    !isDevLink() &&
    fs.lstatSync(path.join(DATA_DIR, ".version"), { throwIfNoEntry: false })?.isFile() &&
    fs.lstatSync(path.join(DATA_DIR, "main.js"), { throwIfNoEntry: false })?.isFile() &&
    installedVersion()
  ) {
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    console.log(L(`✓ ${DATA_DIR} removed`, `✓ ${DATA_DIR} silindi`));
  }
  console.log(
    L(
      IS_WINDOWS
        ? "Restart the browser to unload it. Settings and the activity log are kept in %APPDATA%\\geckobridge and %LOCALAPPDATA%\\geckobridge."
        : "Restart the browser to unload it. Settings and the activity log are kept in ~/.config and ~/.local/state.",
      IS_WINDOWS
        ? "Tamamen çıkması için tarayıcıyı yeniden başlat. Ayarlar ve etkinlik günlüğü %APPDATA%\\geckobridge ve %LOCALAPPDATA%\\geckobridge içinde kalır."
        : "Tamamen çıkması için tarayıcıyı yeniden başlat. Ayarlar ve etkinlik günlüğü ~/.config ve ~/.local/state'te kalır.",
    ),
  );
}
