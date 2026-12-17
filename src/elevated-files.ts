import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { L } from "./i18n.ts";
import { IS_WINDOWS, NAME } from "./paths.ts";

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

export function writeFiles(root: string, planned: { file: string; content: string }[]) {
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

export function removeFiles(root: string, planned: string[]) {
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
