import fs from "node:fs";
import path from "node:path";
import { L } from "./i18n.ts";
import { skillStatus } from "./skill.ts";
import { claudeHookInstalled, claudeSettingsFile } from "./hooks.ts";
import { openCodePluginFile, openCodePluginInstalled } from "./opencode.ts";
import { childActorStatus } from "./mac-child.ts";
import { inspectMacBundle } from "./mac-signing.ts";
import {
  type Browser,
  browserAt,
  findBrowsers,
  installedVersion,
  loaderBundleFiles,
  loaderStatus,
  unsupportedInstalls,
} from "./install.ts";
import { installationFor } from "./launch.ts";
import { legacyFindings } from "./legacy.ts";
import { agentProfile, PROFILES_DIR } from "./profiles.ts";
import { activeConfigPath } from "./config-file.ts";
import { checkedConfig, readPermissions } from "./config.ts";
import { DATA_DIR, LOG_FILE, PACKAGE, PERMISSIONS_FILE, SERVER_NAME, VERSION, displayEndpoint } from "./paths.ts";
import { call } from "./zen.ts";
import { installationDirectory, browserResolver, instanceLabel } from "./instances.ts";

const ok = (s: string) => console.log(`✓ ${s}`);
const bad = (s: string, fix?: string) => console.log(`✗ ${s}${fix ? `\n    → ${fix}` : ""}`);

function reportMacSigning(browser: Browser) {
  const mac = inspectMacBundle(browser.dir, loaderBundleFiles(browser.dir));
  if (!mac) return;
  if (mac.quarantine.status === "pending") {
    console.log(
      `⚠ ${browser.name}: ${L(
        `app bundle appears to await first Gatekeeper approval (com.apple.quarantine). If macOS refuses to open it, reinstall a clean copy of the browser, open it once from Finder, then run ${PACKAGE} install.`,
        `uygulama paketi ilk Gatekeeper onayını bekliyor görünüyor (com.apple.quarantine). macOS açmayı reddederse tarayıcının temiz bir kopyasını kurup Finder'dan bir kez açın, ardından ${PACKAGE} install çalıştırın.`,
      )}`,
    );
  } else if (mac.quarantine.status === "unknown") {
    console.log(
      `⚠ ${browser.name}: ${L("could not inspect macOS quarantine attribute", "macOS quarantine özelliği denetlenemedi")} (${mac.quarantine.detail})`,
    );
  }
  switch (mac.signature.status) {
    case "valid":
      ok(`${browser.name}: ${L("app signature valid", "uygulama imzası geçerli")}`);
      break;
    case "expected-loader":
      console.log(
        `  ${browser.name}: ${L("app bundle seal modified (consistent with the GeckoBridge loader)", "uygulama paket mührü değişmiş (GeckoBridge yükleyicisiyle tutarlı)")}`,
      );
      break;
    case "custom-loader":
      console.log(
        `⚠ ${browser.name}: ${L("app bundle seal modified on a custom autoconfig file; verify it matches your setup", "uygulama paket mührü özel bir autoconfig dosyasında değişmiş; kurulumunuzla eşleştiğini doğrulayın")}`,
      );
      break;
    case "unexpected":
      console.log(
        `⚠ ${browser.name}: ${L("unexpected macOS signature verification error", "beklenmeyen macOS imza doğrulama hatası")} (${mac.signature.detail})`,
      );
      break;
    case "unavailable":
      console.log(
        `⚠ ${browser.name}: ${L("could not verify macOS app signature", "macOS uygulama imzası doğrulanamadı")} (${mac.signature.detail})`,
      );
      break;
  }
}

export async function doctor() {
  let problems = 0;
  const fail = (s: string, fix?: string) => {
    problems++;
    bad(s, fix);
  };
  console.log(`${PACKAGE} ${VERSION}\n`);

  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 22) ok(`Node ${process.versions.node}`);
  else fail(`Node ${process.versions.node}`, L("Node 22 or newer is required.", "Node 22 ya da daha yenisi gerekli."));

  const browsers = findBrowsers();
  const selectedBrowser = browserResolver.choice().choice.browser;
  if (selectedBrowser && /[\\/]/.test(selectedBrowser)) {
    const custom = browserAt(installationDirectory(selectedBrowser));
    if (custom && !browsers.some((b) => b.dir === custom.dir)) browsers.push(custom);
  }
  const loaded = browsers.filter((b) => loaderStatus(b.dir) !== "missing");
  for (const b of browsers) {
    const status = loaderStatus(b.dir);
    if (status === "missing") console.log(`  ${b.name} (${b.dir}): ${L("not installed", "kurulu değil")}`);
    else {
      ok(
        `${b.name}: ${status === "legacy" ? L("loaded by a custom block", "elle eklenmiş blokla yükleniyor") : L("loader installed", "yükleyici kurulu")} (${b.dir})`,
      );
      if (process.platform === "darwin") reportMacSigning(b);
    }
  }
  if (!loaded.length) {
    const flatpak = unsupportedInstalls();
    fail(
      L("No browser has the loader.", "Hiçbir tarayıcıda yükleyici yok."),
      `${PACKAGE} install` +
        (flatpak.length
          ? L(
              ` (Flatpak/Snap can't be supported: ${flatpak.join(", ")})`,
              ` (Flatpak/Snap desteklenemiyor: ${flatpak.join(", ")})`,
            )
          : ""),
    );
  }

  const files = installedVersion();
  if (process.platform === "darwin" && loaded.length && files) {
    const status = childActorStatus(DATA_DIR, files);
    if (status !== "current")
      fail(
        L(
          `macOS content actor files are missing or outdated for bridge ${files}.`,
          `macOS içerik aktör dosyaları ${files} sürümü için eksik veya eski.`,
        ),
        `${PACKAGE} install`,
      );
  }
  if (!files || !fs.existsSync(DATA_DIR))
    fail(L(`No browser files in ${DATA_DIR}.`, `${DATA_DIR} içinde tarayıcı dosyaları yok.`), `${PACKAGE} install`);
  else if (files === "dev") ok(L(`${DATA_DIR} → development symlink`, `${DATA_DIR} → geliştirme bağı`));
  else if (files !== VERSION)
    console.log(
      `  ${L(`browser files ${files}, package ${VERSION}: automatic sync only upgrades; run ${PACKAGE} install for an intentional downgrade`, `tarayıcı dosyaları ${files}, paket ${VERSION}: otomatik eşitleme yalnızca yükseltir, eski sürüme dönmek için ${PACKAGE} install çalıştırın`)}`,
    );
  else ok(L(`browser files ${files}`, `tarayıcı dosyaları ${files}`));

  // why: The inbox still delivers on the next tool call without an installed prompt hook.
  if (fs.existsSync(path.dirname(claudeSettingsFile())))
    if (claudeHookInstalled()) ok(L("Claude Code: prompt hook installed", "Claude Code: prompt hook'u kurulu"));
    else
      console.log(
        `  Claude Code: ${L("prompt hook not installed", "prompt hook'u kurulu değil")} → ${PACKAGE} hooks install`,
      );
  if (fs.existsSync(path.dirname(path.dirname(openCodePluginFile()))))
    if (openCodePluginInstalled()) ok(L("OpenCode: plugin installed", "OpenCode: plugin kurulu"));
    else console.log(`  OpenCode: ${L("plugin not installed", "plugin kurulu değil")} → ${PACKAGE} hooks install`);

  // why: The optional skill should not make a healthy installation fail doctor.
  for (const { client, status } of skillStatus()) {
    if (status === "current") ok(L(`${client}: skill installed`, `${client}: skill kurulu`));
    else if (status === "newer")
      ok(L(`${client}: skill installed by a newer version`, `${client}: skill daha yeni bir sürümle kurulmuş`));
    else if (status === "missing")
      console.log(`  ${client}: ${L("skill not installed", "skill kurulu değil")} → ${PACKAGE} skill install`);
    else if (status === "outdated")
      console.log(
        `  ${client}: ${L("skill outdated: updated when the MCP client starts the server", "skill eski: MCP istemcisi sunucuyu başlatınca güncellenir")}`,
      );
    else
      console.log(
        `  ${client}: ${L("skill edited, so it isn't updated; this replaces it", "skill düzenlenmiş, bu yüzden güncellenmiyor; şu komut yenisiyle değiştirir")} → ${PACKAGE} skill install`,
      );
  }

  try {
    const instances = await browserResolver.list();
    const { choice } = browserResolver.choice();
    console.log(`Browser mode: ${choice.browserMode}`);
    if (instances.length) console.log("Running browser instances:");
    for (const entry of instances)
      console.log(
        `  ${instanceLabel(entry)} (pid ${entry.pid}) — ${entry.browserMode ?? "together"} — ${entry.installationDir} — ${entry.profileDir}`,
      );
    const selected = await browserResolver.resolve().catch(() => undefined);
    let installation = selected?.instance?.installationDir;
    if (!installation) {
      try {
        installation = installationFor(choice.browser, () => browsers).dir;
      } catch {}
    }
    console.log(
      `Agent profile: ${installation ? agentProfile(installation) : path.join(PROFILES_DIR, "<installation>", "agent")}`,
    );
    const { socket, instance, reason } = selected ?? (await browserResolver.resolve());
    console.log(
      `Selected: ${instance ? `${instanceLabel(instance)} (pid ${instance.pid})` : displayEndpoint(socket)} (${reason})`,
    );
    const [reply] = await call("ping", {}, 5000);
    const info = JSON.parse(reply.type === "text" ? reply.text : "{}");
    ok(
      L(
        `bridge running in ${info.browser} ${info.browserVersion} (files ${info.version})`,
        `köprü ${info.browser} ${info.browserVersion} içinde çalışıyor (dosyalar ${info.version})`,
      ),
    );
    if (info.onDisk && info.version !== info.onDisk) {
      const advice = info.startError
        ? L(
            `Reload failed. Check ${LOG_FILE} before restarting.`,
            `Yenileme başarısız. Yeniden başlatmadan önce ${LOG_FILE} dosyasına bakın.`,
          )
        : !info.safeReload
          ? L("Restart the browser once when work is finished.", "İşler bitince tarayıcıyı bir kez yeniden başlatın.")
          : info.updatePending
            ? L("Waiting for browser work to finish.", "Tarayıcıdaki işlemlerin bitmesi bekleniyor.")
            : L("Reconnect the MCP client to request a reload.", "Yenilemek için MCP istemcisini yeniden bağlayın.");
      console.log(`  ${L(`files on disk ${info.onDisk}`, `diskteki dosyalar ${info.onDisk}`)}. ${advice}`);
    }
  } catch (error) {
    fail(
      (error as Error).message,
      L(
        `Is the browser open? After installing, restart it once. Errors: ${LOG_FILE}`,
        `Tarayıcı açık mı? Kurduktan sonra bir kez yeniden başlat. Hatalar: ${LOG_FILE}`,
      ),
    );
  }

  const config = checkedConfig();
  if (config.mode === "custom" || fs.existsSync(PERMISSIONS_FILE))
    try {
      readPermissions();
      ok(L(`custom permissions: ${PERMISSIONS_FILE}`, `özel izinler: ${PERMISSIONS_FILE}`));
    } catch (e) {
      fail(
        (e as Error).message,
        L(`fix the file, or: ${PACKAGE} config mode auto`, `dosyayı düzelt ya da: ${PACKAGE} config mode auto`),
      );
    }
  ok(
    L(
      `mode ${config.mode}, ${config.sites.mode} of ${config.sites[config.sites.mode].length} site(s) (${activeConfigPath()})`,
      `mod ${config.mode}, ${config.sites[config.sites.mode].length} siteli ${config.sites.mode} (${activeConfigPath()})`,
    ),
  );

  for (const { text, fix, problem } of legacyFindings({ browsers })) {
    if (problem) fail(text, fix);
    else console.log(`⚠ ${text}\n    → ${fix}`);
  }

  console.log(
    L(
      `\nIn Claude Code: claude mcp add --scope user ${SERVER_NAME} -- ${PACKAGE}`,
      `\nClaude Code'da: claude mcp add --scope user ${SERVER_NAME} -- ${PACKAGE}`,
    ),
  );
  console.log(`Codex: codex mcp add ${SERVER_NAME} -- ${PACKAGE}`);
  console.log(
    problems ? L(`\n${problems} problem(s).`, `\n${problems} sorun var.`) : L("\nAll good.", "\nHer şey yolunda."),
  );
  if (problems) process.exitCode = 1;
}
