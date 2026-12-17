import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { IS_WINDOWS } from "./paths.ts";

export type Browser = { name: string; dir: string };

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
