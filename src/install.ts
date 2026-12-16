// why: Keep any existing autoconfig and append only the bridge's marked block.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { L } from "./i18n.ts";
import { DATA_DIR, IS_WINDOWS, NAME, PACKAGE, PACKAGE_DIR, SERVER_NAME, VERSION } from "./paths.ts";
import { call } from "./zen.ts";

const BEGIN = `// BEGIN ${NAME}`;
const END = `// END ${NAME}`;
// why: Recognize unmarked loaders from older development installs.
const LEGACY = "resource://zenmcp/main.js";

// why: macOS Seatbelt ignores read_path_whitelist and only allows content processes to read inside the app bundle.
export const MACOS_CHILD_FILES = [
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
] as const;

export const childActorDir = (browserDir: string) => path.join(browserDir, `${NAME}-child`);

export function planMacChildFiles(
  browserDir: string,
  sourceDir = path.join(PACKAGE_DIR, "browser"),
  version = VERSION,
): { file: string; content: string }[] {
  const dest = childActorDir(browserDir);
  const writes = MACOS_CHILD_FILES.map((rel) => ({
    file: path.join(dest, ...rel.split("/")),
    content: fs.readFileSync(path.join(sourceDir, ...rel.split("/")), "utf8"),
  }));
  writes.push({ file: path.join(dest, ".version"), content: version + "\n" });
  return writes;
}

export function childActorStatus(browserDir: string, expected = VERSION): "current" | "outdated" | "missing" {
  const dest = childActorDir(browserDir);
  if (!fs.existsSync(path.join(dest, "actors", "ZenMcpChild.sys.mjs"))) return "missing";
  try {
    const found = fs.readFileSync(path.join(dest, ".version"), "utf8").trim();
    return found === expected ? "current" : "outdated";
  } catch {
    return "outdated";
  }
}

export type Browser = { name: string; dir: string };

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
      .setSubstitution("zenmcp", Services.io.newFileURI(dir));
    Services.scriptloader.loadSubScript("resource://zenmcp/main.js", { zenMcpDir: dir.path, zenMcpName: "${NAME}" });
  }
} catch (e) {
  Components.utils.reportError(e);
}
${END}
`;
}

export function browserAt(dir: string): Browser | null {
  try {
    const ini = fs.readFileSync(path.join(dir, "application.ini"), "utf8");
    const name = /^Name=(.+)$/m.exec(ini)?.[1]?.trim() ?? path.basename(dir);
    return { name, dir };
  } catch {
    return null;
  }
}

export function findBrowsers(): Browser[] {
  const home = os.homedir();
  const dirs: string[] = [];
  if (process.platform === "win32") {
    const roots = [
      process.env.ProgramFiles,
      process.env["ProgramFiles(x86)"],
      process.env.LOCALAPPDATA,
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs"),
    ].filter((v): v is string => !!v);
    for (const root of roots) {
      for (const app of [
        "Zen Browser",
        "Zen",
        "Mozilla Firefox",
        "Firefox Developer Edition",
        "Firefox Nightly",
        "LibreWolf",
        "Floorp",
        "Waterfox",
      ]) {
        dirs.push(path.join(root, app));
      }
    }
    for (const bin of ["zen.exe", "zen-browser.exe", "firefox.exe", "librewolf.exe", "floorp.exe", "waterfox.exe"]) {
      for (const p of (process.env.PATH ?? "").split(path.delimiter)) {
        if (!p) continue;
        try {
          const real = fs.realpathSync(path.join(p, bin));
          dirs.push(path.dirname(real));
        } catch {}
      }
    }
  } else if (process.platform === "darwin") {
    for (const app of [
      "Zen",
      "Zen Browser",
      "Firefox",
      "Firefox Developer Edition",
      "Firefox Nightly",
      "LibreWolf",
      "Floorp",
      "Waterfox",
    ]) {
      for (const base of ["/Applications", path.join(home, "Applications")]) {
        dirs.push(path.join(base, `${app}.app`, "Contents", "Resources"));
      }
    }
  } else {
    dirs.push(
      "/opt/zen-browser-bin",
      "/opt/zen-browser",
      "/opt/zen",
      "/usr/lib/zen-browser",
      "/usr/lib64/zen-browser",
      path.join(home, ".tarball-installations", "zen"),
      "/usr/lib/firefox",
      "/usr/lib64/firefox",
      "/opt/firefox",
      "/usr/lib/firefox-developer-edition",
      "/usr/lib/librewolf",
      "/opt/librewolf",
      "/opt/floorp",
      "/usr/lib/floorp",
      "/opt/waterfox",
      "/usr/lib/waterfox",
    );
    for (const bin of ["zen-browser", "zen", "firefox", "librewolf", "floorp", "waterfox"]) {
      for (const p of (process.env.PATH ?? "").split(path.delimiter)) {
        try {
          const real = fs.realpathSync(path.join(p, bin));
          dirs.push(path.dirname(real));
        } catch {}
      }
    }
  }
  const seen = new Set<string>();
  const found: Browser[] = [];
  for (const dir of dirs) {
    let real: string;
    try {
      real = fs.realpathSync(dir);
    } catch {
      continue;
    }
    if (seen.has(real)) continue;
    seen.add(real);
    const browser = browserAt(real);
    if (browser) found.push(browser);
  }
  return found.sort((a, b) => Number(/zen/i.test(b.name)) - Number(/zen/i.test(a.name)));
}

export function unsupportedInstalls(): string[] {
  if (IS_WINDOWS) return [];
  const out: string[] = [];
  for (const [id, label] of [
    ["app.zen_browser.zen", "Zen (Flatpak)"],
    ["org.mozilla.firefox", "Firefox (Flatpak)"],
  ]) {
    if (spawnSync("flatpak", ["info", id], { stdio: "ignore" }).status === 0) out.push(label);
  }
  if (fs.existsSync("/snap/firefox")) out.push("Firefox (Snap)");
  return out;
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
  return text.includes(LEGACY) ? "legacy" : "missing";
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
  if (text.includes(LEGACY)) return { status: "legacy", writes: [] };
  return { status: "append", writes: [{ file: existing.cfg, content: text.replace(/\n*$/, "\n\n") + block }] };
}

function planUninstall(dir: string): string[] | { file: string; content: string }[] {
  const ours = [path.join(dir, "defaults", "pref", `${NAME}-prefs.js`), path.join(dir, `${NAME}.cfg`)];
  if (ours.some((f) => fs.existsSync(f))) return ours.filter((f) => fs.existsSync(f));
  const existing = existingAutoconfig(dir);
  if (!existing) return [];
  const text = fs.readFileSync(existing.cfg, "utf8");
  const start = text.indexOf(BEGIN);
  if (start < 0) return [];
  const end = text.indexOf(END, start);
  const after = end < 0 ? text.length : end + END.length + 1;
  return [{ file: existing.cfg, content: text.slice(0, start).replace(/\n+$/, "\n") + text.slice(after) }];
}

// why: Files may be written or removed with sudo; a symlink in the path, now or swapped in later, leads out of the browser folder, so callers use the resolved path.
export function assertInside(root: string, file: string) {
  const base = fs.realpathSync(root);
  let dir = path.dirname(file);
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  const real = fs.realpathSync(dir);
  const resolved = path.join(real, path.relative(dir, file));
  if (
    (real !== base && !real.startsWith(base + path.sep)) ||
    fs.lstatSync(resolved, { throwIfNoEntry: false })?.isSymbolicLink()
  )
    throw new Error(
      L(
        `${file} leads outside ${root}; add the loader by hand.`,
        `${file} ${root} dışına çıkıyor; yükleyiciyi elle ekle.`,
      ),
    );
  return resolved;
}

// why: sudo resolves the path again, so every directory on it must be one only root (or macOS admins, who can sudo anyway) can change; members of group 0 are not necessarily root.
export function assertRootChain(file: string) {
  let dir = path.dirname(file);
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  for (;;) {
    const stat = fs.lstatSync(dir);
    const groupOk = process.platform === "darwin" && stat.gid === 80;
    if (stat.isSymbolicLink() || stat.uid !== 0 || (stat.mode & 0o002) !== 0 || ((stat.mode & 0o020) !== 0 && !groupOk))
      throw new Error(
        L(
          `${dir} can be changed by a non-root user, so ${file} is not written with sudo; add the loader by hand.`,
          `${dir} root olmayan bir kullanıcı tarafından değiştirilebilir, bu yüzden ${file} sudo ile yazılmıyor; yükleyiciyi elle ekle.`,
        ),
      );
    if (dir === path.dirname(dir)) return;
    dir = path.dirname(dir);
  }
}

const psSingle = (s: string) => "'" + s.replaceAll("'", "''") + "'";

function runElevatedWindows(lines: string[]): { ok: boolean; error?: string } {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${NAME}-`));
  const errFile = path.join(tmp, "error.txt");
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "try {",
    ...lines.map((line) => "  " + line),
    "} catch {",
    `  $_ | Out-String | Set-Content -LiteralPath ${psSingle(errFile)} -Encoding UTF8`,
    "  exit 1",
    "}",
  ].join("\r\n");
  try {
    // why: UTF-16LE Base64 avoids every PowerShell/CreateProcess quoting edge case for paths with spaces or Unicode.
    const inner = Buffer.from(script, "utf16le").toString("base64");
    const outer = Buffer.from(
      `$ProgressPreference = 'SilentlyContinue'; $p = Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand','${inner}'); if ($null -eq $p) { exit 1 }; exit $p.ExitCode`,
      "utf16le",
    ).toString("base64");
    const res = spawnSync("powershell.exe", ["-NoProfile", "-EncodedCommand", outer], {
      stdio: "ignore",
      windowsHide: true,
    });
    const error = fs.existsSync(errFile) ? fs.readFileSync(errFile, "utf8").trim() : undefined;
    return { ok: res.status === 0 && !error, error };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function writeFiles(root: string, planned: { file: string; content: string }[]) {
  const writes = planned.map((w) => ({ ...w, file: assertInside(root, w.file) }));
  const needSudo: { file: string; content: string }[] = [];
  for (const w of writes) {
    try {
      fs.mkdirSync(path.dirname(w.file), { recursive: true });
      fs.writeFileSync(w.file, w.content);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EACCES" && (e as NodeJS.ErrnoException).code !== "EPERM") throw e;
      needSudo.push(w);
    }
  }
  if (!needSudo.length) return;

  if (IS_WINDOWS) {
    console.log(
      L(
        "The browser folder requires Administrator permission; Windows UAC will ask to approve.",
        "Tarayıcı klasörü Yönetici izni gerektiriyor; Windows UAC onay isteyecek.",
      ),
    );
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${NAME}-`));
    try {
      const lines: string[] = [];
      for (const [i, w] of needSudo.entries()) {
        const src = path.join(tmp, String(i));
        fs.writeFileSync(src, w.content);
        lines.push(`New-Item -ItemType Directory -Force -Path ${psSingle(path.dirname(w.file))} | Out-Null`);
        lines.push(`Copy-Item -LiteralPath ${psSingle(src)} -Destination ${psSingle(w.file)} -Force`);
      }
      const result = runElevatedWindows(lines);
      const missing = needSudo.find((w) => !fs.existsSync(w.file));
      if (!result.ok || missing)
        throw new Error(
          L(
            `Could not write ${(missing ?? needSudo[0]).file}${result.error ? `: ${result.error}` : "."}`,
            `${(missing ?? needSudo[0]).file} yazılamadı${result.error ? `: ${result.error}` : "."}`,
          ),
        );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    return;
  }
  for (const w of needSudo) assertRootChain(w.file);
  console.log(
    L(
      "The browser folder belongs to root; sudo will ask for your password.",
      "Tarayıcı klasörü root'un; sudo şifreni soracak.",
    ),
  );
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${NAME}-`));
  try {
    for (const [i, w] of needSudo.entries()) {
      const src = path.join(tmp, String(i));
      fs.writeFileSync(src, w.content);
      // why: GNU and BSD install disagree on -D, so create the folder separately.
      const ok =
        spawnSync("sudo", ["mkdir", "-p", path.dirname(w.file)], { stdio: "inherit" }).status === 0 &&
        spawnSync("sudo", ["install", "-m", "644", src, w.file], { stdio: "inherit" }).status === 0;
      if (!ok) throw new Error(L(`Could not write ${w.file}.`, `${w.file} yazılamadı.`));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function removeFiles(root: string, planned: string[]) {
  const files = planned.map((f) => assertInside(root, f));
  const needElevated: string[] = [];
  for (const f of files) {
    try {
      fs.rmSync(f);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") continue;
      if (IS_WINDOWS) {
        needElevated.push(f);
        continue;
      }
      assertRootChain(f);
      if (spawnSync("sudo", ["rm", "-f", f], { stdio: "inherit" }).status !== 0)
        throw new Error(L(`Could not remove ${f}.`, `${f} silinemedi.`), { cause: e });
    }
  }
  if (!needElevated.length) return;
  console.log(
    L(
      "The browser folder requires Administrator permission; Windows UAC will ask to approve.",
      "Tarayıcı klasörü Yönetici izni gerektiriyor; Windows UAC onay isteyecek.",
    ),
  );
  const result = runElevatedWindows(
    needElevated.map((f) => `Remove-Item -LiteralPath ${psSingle(f)} -Force -ErrorAction SilentlyContinue`),
  );
  const remaining = needElevated.find((f) => fs.existsSync(f));
  if (!result.ok || remaining)
    throw new Error(
      L(
        `Could not remove ${remaining ?? needElevated[0]}${result.error ? `: ${result.error}` : "."}`,
        `${remaining ?? needElevated[0]} silinemedi${result.error ? `: ${result.error}` : "."}`,
      ),
    );
}

function removeDir(root: string, target: string) {
  if (!fs.existsSync(target) && !fs.lstatSync(target, { throwIfNoEntry: false })) return;
  const resolved = assertInside(root, target);
  try {
    fs.rmSync(resolved, { recursive: true, force: true });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return;
    if (IS_WINDOWS) throw e;
    assertRootChain(resolved);
    if (spawnSync("sudo", ["rm", "-rf", resolved], { stdio: "inherit" }).status !== 0)
      throw new Error(L(`Could not remove ${resolved}.`, `${resolved} silinemedi.`), { cause: e });
  }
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

// why: Refresh macOS app-bundle child actors when writable without prompting for sudo during MCP startup.
export function syncMacChildActors({
  platform = process.platform,
  browsers = findBrowsers(),
  sourceDir = path.join(PACKAGE_DIR, "browser"),
  version = VERSION,
} = {}) {
  if (platform !== "darwin") return 0;
  let updated = 0;
  for (const browser of browsers) {
    if (loaderStatus(browser.dir) === "missing") continue;
    try {
      const writes = planMacChildFiles(browser.dir, sourceDir, version).map((w) => ({
        ...w,
        file: assertInside(browser.dir, w.file),
      }));
      for (const w of writes) {
        fs.mkdirSync(path.dirname(w.file), { recursive: true });
        fs.writeFileSync(w.file, w.content);
      }
      updated++;
    } catch {}
  }
  return updated;
}

function copyBrowserFiles() {
  if (isDevLink()) return;
  fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
  const tmp = `${DATA_DIR}.new`;
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.cpSync(path.join(PACKAGE_DIR, "browser"), tmp, { recursive: true });
  fs.writeFileSync(path.join(tmp, ".version"), VERSION + "\n");
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  fs.renameSync(tmp, DATA_DIR);
  syncMacChildActors();
}

// why: MCP startup can activate newer package files without modifying the privileged loader.
// why: A browser that kept running while another one triggered the copy still runs the old files.
export async function syncBrowserFiles({
  installed = installedVersion(),
  copy = copyBrowserFiles,
  request = call,
} = {}) {
  if (!installed || installed === "dev") return;
  if (installed !== VERSION) copy();
  const running = await request("ping", {}, 2_000)
    .then((content) => JSON.parse((content[0] as { text: string }).text).version as string)
    .catch(() => null);
  if (running && running !== VERSION) await request("reload", {}, 10_000).catch(() => {});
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
  const browsers = chooseBrowsers(args);
  const childSource = isDevLink() ? fs.realpathSync(DATA_DIR) : path.join(PACKAGE_DIR, "browser");
  for (const browser of browsers) {
    const plan = planInstall(browser.dir);
    const childWrites = process.platform === "darwin" ? planMacChildFiles(browser.dir, childSource) : [];
    writeFiles(browser.dir, [...plan.writes, ...childWrites]);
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
  if (isDevLink())
    console.log(
      L(
        `✓ ${DATA_DIR} is a symlink (development setup), not touched`,
        `✓ ${DATA_DIR} bir bağ (geliştirme kurulumu), dokunulmadı`,
      ),
    );
  else {
    copyBrowserFiles();
    console.log(L(`✓ browser files copied to ${DATA_DIR}`, `✓ tarayıcı dosyaları ${DATA_DIR} klasörüne kopyalandı`));
  }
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

export async function uninstall(args: string[]) {
  const browsers = args.includes("--browser") ? chooseBrowsers(args) : findBrowsers();
  for (const browser of browsers) {
    const plan = planUninstall(browser.dir);
    if (plan.length) {
      if (typeof plan[0] === "string") removeFiles(browser.dir, plan as string[]);
      else writeFiles(browser.dir, plan as { file: string; content: string }[]);
      console.log(L(`✓ ${browser.name}: loader removed`, `✓ ${browser.name}: yükleyici kaldırıldı`));
    }
    if (process.platform === "darwin") removeDir(browser.dir, childActorDir(browser.dir));
  }
  if (!isDevLink()) {
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    console.log(L(`✓ ${DATA_DIR} removed`, `✓ ${DATA_DIR} silindi`));
  }
  console.log(
    L(
      IS_WINDOWS
        ? "Restart the browser to unload it. Settings and the activity log are kept in %APPDATA%\\zen-mcp and %LOCALAPPDATA%\\zen-mcp."
        : "Restart the browser to unload it. Settings and the activity log are kept in ~/.config and ~/.local/state.",
      IS_WINDOWS
        ? "Tamamen çıkması için tarayıcıyı yeniden başlat. Ayarlar ve etkinlik günlüğü %APPDATA%\\zen-mcp ve %LOCALAPPDATA%\\zen-mcp içinde kalır."
        : "Tamamen çıkması için tarayıcıyı yeniden başlat. Ayarlar ve etkinlik günlüğü ~/.config ve ~/.local/state'te kalır.",
    ),
  );
}
