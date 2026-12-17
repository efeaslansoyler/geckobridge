// why: The 0.5.0 rename leaves files from zen-browser-mcp behind; doctor names each one and the command that resolves it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { clientPid, legacyChannelArgs, processInfo } from "./claude.ts";
import { legacyCodexHooksInstalled } from "./codex-hooks.ts";
import { antigravityHooksFile, legacyAntigravityHookInstalled } from "./hooks.ts";
import type { Browser } from "./browsers.ts";
import { hasLegacyLoader, hasLegacyMacChildren } from "./install.ts";
import { L } from "./i18n.ts";
import { CONFIG_FILE, DATA_DIR, LEGACY_DIRS, LEGACY_NAME, LEGACY_PACKAGE, PACKAGE, STATE_DIR } from "./paths.ts";
import { legacyOpenCodePluginInstalled, openCodePluginFile } from "./opencode.ts";
import { legacySkillStatus, skillTargets } from "./skill.ts";

export type LegacyFinding = { text: string; fix: string; problem: boolean };

function legacyClientEntries(home: string, env: NodeJS.ProcessEnv) {
  const found: string[] = [];
  const claudeFile = path.join(env.CLAUDE_CONFIG_DIR || home, ".claude.json");
  const codexFile = path.join(env.CODEX_HOME || path.join(home, ".codex"), "config.toml");
  try {
    const config = JSON.parse(fs.readFileSync(claudeFile, "utf8"));
    const scopes = [config, ...Object.values<any>(config.projects ?? {})];
    for (const [name, server] of scopes.flatMap((scope) => Object.entries<any>(scope?.mcpServers ?? {})))
      if ([server?.command, ...(server?.args ?? [])].some((v) => path.basename(String(v)) === LEGACY_PACKAGE))
        found.push(`Claude Code: ${name}`);
  } catch {}
  try {
    if (fs.readFileSync(codexFile, "utf8").includes(LEGACY_PACKAGE)) found.push("Codex");
  } catch {}
  return [...new Set(found)];
}

export function legacyFindings({
  browsers = [] as Browser[],
  home = os.homedir(),
  env = process.env,
  dirs = LEGACY_DIRS,
  clientArgs = processInfo(clientPid())?.args ?? [],
} = {}): LegacyFinding[] {
  const out: LegacyFinding[] = [];
  const add = (text: string, fix: string, problem = false) => out.push({ text, fix, problem });
  for (const b of browsers)
    if (hasLegacyLoader(b.dir) || (process.platform === "darwin" && hasLegacyMacChildren()))
      add(
        L(
          `${b.name} still has the old ${LEGACY_NAME} loader, so two bridges would start in it.`,
          `${b.name} içinde eski ${LEGACY_NAME} yükleyicisi duruyor, bu yüzden iki köprü birlikte başlar.`,
        ),
        `${PACKAGE} install`,
        true,
      );
  const oldDirs: [string, string, string][] = [
    [dirs.config, CONFIG_FILE, L("settings and permissions", "ayarlar ve izinler")],
    [dirs.state, STATE_DIR, L("recipes and activity log", "recipe'ler ve etkinlik günlüğü")],
    [dirs.data, DATA_DIR, L("old browser files", "eski tarayıcı dosyaları")],
  ];
  for (const [dir, replacement, what] of oldDirs)
    if (fs.existsSync(dir))
      add(
        L(`${dir} (${what}) is left from ${LEGACY_PACKAGE}.`, `${dir} (${what}) ${LEGACY_PACKAGE} sürümünden kalmış.`),
        L(
          `copy what you still need next to ${path.dirname(replacement)}, then delete it`,
          `hâlâ gereken dosyaları ${path.dirname(replacement)} yanına kopyala, sonra sil`,
        ),
      );
  for (const { client, dir, untouched } of legacySkillStatus(skillTargets(home, env)))
    add(
      L(
        `${client}: the old zen-browser skill is still in ${dir}.`,
        `${client}: eski zen-browser skill'i ${dir} içinde duruyor.`,
      ),
      untouched
        ? `${PACKAGE} skill install`
        : L("you edited it, so delete the folder by hand", "düzenlenmiş, klasörü elle sil"),
    );
  if (legacyCodexHooksInstalled(env.CODEX_HOME || path.join(home, ".codex")))
    add(
      L("Codex: hooks from Zen MCP are still configured.", "Codex: Zen MCP hook'ları hâlâ tanımlı."),
      `${PACKAGE} hooks install`,
    );
  if (legacyOpenCodePluginInstalled(openCodePluginFile(env, home)))
    add(
      L("OpenCode: the old zen-browser plugin is still installed.", "OpenCode: eski zen-browser plugin'i hâlâ kurulu."),
      `${PACKAGE} hooks install`,
    );
  if (legacyAntigravityHookInstalled(antigravityHooksFile(home)))
    add(
      L(
        "Antigravity CLI: the old zen-browser hook is still configured.",
        "Antigravity CLI: eski zen-browser hook'u hâlâ tanımlı.",
      ),
      `${PACKAGE} hooks install`,
    );
  for (const entry of legacyClientEntries(home, env))
    add(
      L(
        `${entry} still starts the old ${LEGACY_PACKAGE} command.`,
        `${entry} hâlâ eski ${LEGACY_PACKAGE} komutunu başlatıyor.`,
      ),
      L(
        `remove it and add ${PACKAGE}: see "Migrating from ${LEGACY_PACKAGE}" in the README`,
        `kaldırıp ${PACKAGE} ekle: README'deki "Migrating from ${LEGACY_PACKAGE}" bölümüne bak`,
      ),
    );
  if (legacyChannelArgs(clientArgs))
    add(
      L(
        "This Claude Code session was started with --dangerously-load-development-channels server:zen.",
        "Bu Claude Code oturumu --dangerously-load-development-channels server:zen ile başlatılmış.",
      ),
      "claude --dangerously-load-development-channels server:geckobridge",
    );
  return out;
}
