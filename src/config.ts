import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { activeConfigPath, readConfig, readRawConfig, writeConfig } from "./config-file.ts";
import { L } from "./i18n.ts";
import { CONFIG_FILE, IS_WINDOWS, PACKAGE, PERMISSIONS_FILE } from "./paths.ts";
import { examplePermissions, parsePermissions, ruleOf } from "../browser/Policy.sys.mjs";

import {
  BROWSER_MODES,
  normalizeConfig,
  normalizeDomain,
  unknownConfigKeys,
  parseBrowserMode,
  type Config,
} from "../browser/SiteRules.sys.mjs";

export { readConfig };

export function checkedConfig() {
  const raw = readRawConfig();
  const config = normalizeConfig(raw);
  for (const key of unknownConfigKeys(raw))
    console.warn(L(`⚠ Unknown config key: ${key}`, `⚠ Bilinmeyen config anahtarı: ${key}`));
  return config;
}

export function setLaunchPreference(launch: Config["launch"]) {
  writeConfig({ ...readConfig(), launch });
}

export function launchRule(config = readConfig()) {
  return config.launch ?? "ask";
}

const MODE_TEXT = {
  ask: ["Agent asks before every action", "Ajan her işlemden önce izin ister"],
  auto: ["Agent asks only before risky operations", "Ajan yalnızca riskli işlemlerden önce izin ister"],
  custom: [`Your own rules in ${PERMISSIONS_FILE}`, `Kendi kuralların: ${PERMISSIONS_FILE}`],
};

export function readPermissions() {
  if (!fs.existsSync(PERMISSIONS_FILE))
    throw new Error(
      L(
        `${PERMISSIONS_FILE} doesn't exist. Create it with: ${PACKAGE} config permissions init`,
        `${PERMISSIONS_FILE} yok. Oluşturmak için: ${PACKAGE} config permissions init`,
      ),
    );
  const parsed = parsePermissions(fs.readFileSync(PERMISSIONS_FILE, "utf8"));
  if (parsed.deprecatedLaunch)
    console.warn(
      L(
        "⚠ browser.launch in permissions.jsonc is ignored. Set launch in config.jsonc instead.",
        "⚠ permissions.jsonc içindeki browser.launch yok sayılıyor. launch ayarını config.jsonc içinde yap.",
      ),
    );
  return parsed;
}

function permissionsCommand([action, base = "auto"]: string[]) {
  if (action === "init") {
    if (base !== "ask" && base !== "auto") throw new Error("Use: geckobridge config permissions init [ask|auto]");
    if (fs.existsSync(PERMISSIONS_FILE))
      throw new Error(
        L(
          `${PERMISSIONS_FILE} already exists; edit it, or delete it to start over.`,
          `${PERMISSIONS_FILE} zaten var; düzenle ya da baştan başlamak için sil.`,
        ),
      );
    fs.mkdirSync(path.dirname(PERMISSIONS_FILE), { recursive: true, mode: 0o700 });
    fs.writeFileSync(PERMISSIONS_FILE, examplePermissions(base), { mode: 0o600 });
    console.log(
      L(
        `✓ ${PERMISSIONS_FILE} (every operation, starting from the ${base} template)\n  Edit it, then: ${PACKAGE} config mode custom`,
        `✓ ${PERMISSIONS_FILE} (tüm işlemler, ${base} şablonundan başlayarak)\n  Düzenle, sonra: ${PACKAGE} config mode custom`,
      ),
    );
    return;
  }
  if (action) throw new Error("Use: geckobridge config permissions [init [ask|auto]]");
  const custom = readPermissions();
  const changed = Object.entries(custom.rules).filter(([key, rule]) => rule !== ruleOf(key, custom.base));
  console.log(`${PERMISSIONS_FILE}\n`);
  console.log(L(`base: ${custom.base}`, `temel: ${custom.base}`));
  console.log(
    changed.length
      ? L("changed from the base:", "temelden farklı olanlar:") +
          "\n" +
          changed.map(([key, rule]) => `  ${key}: ${ruleOf(key, custom.base)} → ${rule}`).join("\n")
      : L("nothing changed from the base", "temelden farklı bir şey yok"),
  );
}

function printSites(sites: Config["sites"]) {
  console.log(
    sites.mode === "blocklist"
      ? L("sites: every site except the blocklist", "siteler: blocklist dışındaki her site")
      : L("sites: only the allowlist", "siteler: yalnızca allowlist"),
  );
  for (const list of ["blocklist", "allowlist"] as const)
    console.log(`  ${list}${sites.mode === list ? " *" : ""}: ${sites[list].join(", ") || "—"}`);
  console.log(`  overrides: ${JSON.stringify(sites.overrides)}`);
}

function editConfig() {
  if (!fs.existsSync(CONFIG_FILE)) writeConfig(readConfig());
  const editor = process.env.VISUAL || process.env.EDITOR || (IS_WINDOWS ? "notepad" : "vi");
  const result = fs.existsSync(editor)
    ? spawnSync(editor, [CONFIG_FILE], { stdio: "inherit" })
    : IS_WINDOWS
      ? spawnSync(`${editor} "%GB_CONFIG_FILE%"`, {
          shell: true,
          stdio: "inherit",
          env: { ...process.env, GB_CONFIG_FILE: CONFIG_FILE },
        })
      : spawnSync("/bin/sh", ["-c", `${editor} "$1"`, "editor", CONFIG_FILE], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Editor failed: ${result.signal ?? result.status}`);
  if (!fs.existsSync(CONFIG_FILE)) throw new Error(`Missing config: ${CONFIG_FILE}`);
  checkedConfig();
  console.log(`✓ ${CONFIG_FILE}`);
}

function fieldCommand(config: Config, command: string, args: string[]) {
  if (args.length !== (command === "get" ? 1 : 2))
    throw new Error("Use: geckobridge config get <key> | set <key> <value>");
  const [path, input] = args;
  const [group, key, ...extra] = path.split(".");
  const target = key === undefined ? config : Object.hasOwn(config, group) ? config[group as keyof Config] : null;
  const field = key ?? group;
  if (extra.length || !target || typeof target !== "object" || !Object.hasOwn(target, field))
    throw new Error(`Unknown config key: ${path}`);
  const value = Reflect.get(target, field);
  if (command === "get") {
    console.log(typeof value === "string" ? value : JSON.stringify(value));
    return;
  }
  if (value !== null && typeof value === "object")
    throw new Error("Use config edit or config site to change lists and groups.");
  const typed =
    input === "null"
      ? null
      : typeof value === "number" && /^\d+$/.test(input)
        ? Number(input)
        : typeof value === "boolean" && ["true", "false"].includes(input)
          ? input === "true"
          : input;
  Reflect.set(target, field, typed);
  if (path === "mode" && typed === "custom") readPermissions();
  writeConfig(config);
  console.log(`✓ ${path}: ${typed}`);
}

export function configCommand(args: string[]) {
  const [cmd, ...rest] = args;
  if (cmd === "path") return console.log(activeConfigPath());
  if (cmd === "init") {
    if (rest.length > 1 || (rest.length && rest[0] !== "--reset"))
      throw new Error("Use: geckobridge config init [--reset]");
    if (!rest.length && fs.existsSync(activeConfigPath()))
      throw new Error(
        L(
          `${activeConfigPath()} already exists. Use --reset to restore defaults.`,
          `${activeConfigPath()} zaten var. Varsayılanlara dönmek için --reset kullan.`,
        ),
      );
    writeConfig(normalizeConfig(), {});
    return console.log(`✓ ${CONFIG_FILE}`);
  }
  if (cmd === "edit") return editConfig();
  if (cmd === "permissions") return permissionsCommand(rest);
  const config = checkedConfig();
  if (cmd === "--json") return console.log(JSON.stringify(config, null, 2));
  if (cmd === "get" || cmd === "set") return fieldCommand(config, cmd, rest);
  if (!cmd) {
    console.log(`${activeConfigPath()}\n`);
    const [en, tr] = MODE_TEXT[config.mode];
    console.log(L(`mode: ${config.mode}  (${en})`, `mod: ${config.mode}  (${tr})`));
    printSites(config.sites);
    console.log(`browser: ${config.browser ?? "(automatic)"}${config.profile ? ` / ${config.profile}` : ""}`);
    console.log(`browserMode: ${config.browserMode}`);
    console.log(`launch: ${config.launch}`);
    console.log(`language: ${config.language}`);
    for (const group of ["notifications", "shortcuts", "timeouts", "activity"] as const)
      for (const [key, value] of Object.entries(config[group])) console.log(`${group}.${key}: ${value}`);
    console.log(
      L(
        `workspace: ${config.workspace ?? "(the space you're in)"}`,
        `çalışma alanı: ${config.workspace ?? "(bulunduğun alan)"}`,
      ),
    );
    console.log(
      L(
        `container: ${config.container ?? "off (agent tabs use your logins unless asked otherwise)"}`,
        `container: ${config.container ?? "kapalı (ajan sekmeleri, aksi istenmedikçe senin girişlerini kullanır)"}`,
      ),
    );
    console.log(
      L(
        `\nUsage:\n  ${PACKAGE} config path | --json | init [--reset] | edit\n  ${PACKAGE} config get <key> | set <key> <value>\n  ${PACKAGE} config site rule <domain> ask|auto|clear\n  ${PACKAGE} config mode ask|auto|custom\n  ${PACKAGE} config browser-mode [mode]\n  ${PACKAGE} config permissions [init [ask|auto]]\n  ${PACKAGE} config launch [ask|allow|deny]\n  ${PACKAGE} config site [list] | mode blocklist|allowlist\n  ${PACKAGE} config site block|unblock|allow|disallow <domain>…\n  ${PACKAGE} config workspace <name>|current\n  ${PACKAGE} config container <name>|off\n  ${PACKAGE} config browser <name|dir> [--profile <name|dir>] | clear`,
        `\nKullanım:\n  ${PACKAGE} config path | --json | init [--reset] | edit\n  ${PACKAGE} config get <key> | set <key> <value>\n  ${PACKAGE} config site rule <domain> ask|auto|clear\n  ${PACKAGE} config mode ask|auto|custom\n  ${PACKAGE} config browser-mode [mode]\n  ${PACKAGE} config permissions [init [ask|auto]]\n  ${PACKAGE} config launch [ask|allow|deny]\n  ${PACKAGE} config site [list] | mode blocklist|allowlist\n  ${PACKAGE} config site block|unblock|allow|disallow <alan-adı>…\n  ${PACKAGE} config workspace <ad>|current\n  ${PACKAGE} config container <ad>|off\n  ${PACKAGE} config browser <name|dir> [--profile <name|dir>] | clear`,
      ),
    );
    return;
  }
  if (cmd === "browser-mode") {
    if (rest.length > 1) throw new Error(`Use: config browser-mode [${BROWSER_MODES.join("|")}]`);
    if (!rest.length) console.log(`browserMode: ${config.browserMode}`);
    else {
      const browserMode = parseBrowserMode(rest[0]);
      writeConfig({ ...config, browserMode });
      console.log(`✓ browserMode: ${browserMode}`);
    }
    return;
  }
  if (cmd === "browser") {
    const [browser, flag, profile] = rest.map((value) => value.trim());
    const remaining = { ...config, browser: null, profile: null };
    if (browser === "clear" && rest.length === 1) {
      writeConfig(remaining);
      console.log("✓ browser selection cleared");
    } else if (
      browser &&
      browser !== "clear" &&
      !browser.startsWith("--") &&
      (rest.length === 1 || (rest.length === 3 && flag === "--profile" && profile && !profile.startsWith("--")))
    ) {
      writeConfig({ ...remaining, browser, ...(profile ? { profile } : {}) });
      console.log(`✓ browser: ${browser}${profile ? ` / ${profile}` : ""}`);
    } else throw new Error("Use: geckobridge config browser <name|dir> [--profile <name|dir>] | clear");
    return;
  }
  if (cmd === "launch") {
    const [pref] = rest;
    if (rest.length === 0) {
      console.log(`launch: ${config.launch}`);
      return;
    }
    if (rest.length !== 1 || (pref !== "ask" && pref !== "allow" && pref !== "deny"))
      throw new Error("Use: geckobridge config launch [ask|allow|deny]");
    setLaunchPreference(pref);
    console.log(`✓ launch: ${pref}`);
    return;
  }
  if (cmd === "mode") {
    const mode = rest[0];
    if (mode !== "auto" && mode !== "ask" && mode !== "custom")
      throw new Error(L("mode must be ask, auto or custom.", "mod ask, auto ya da custom olmalı."));
    if (mode === "custom") readPermissions(); // why: Reject a broken permission template at setup time rather than at the user's next browser action.
    writeConfig({ ...config, mode });
    const [en, tr] = MODE_TEXT[mode];
    console.log(L(`✓ mode: ${mode} (${en})`, `✓ mod: ${mode} (${tr})`));
    return;
  }
  if (cmd === "workspace") {
    const name = rest.join(" ").trim();
    if (!name)
      throw new Error(
        L("Use: geckobridge config workspace <name>|current", "Kullanım: geckobridge config workspace <ad>|current"),
      );
    writeConfig({ ...config, workspace: name === "current" ? null : name });
    console.log(
      L(
        `✓ workspace: ${name === "current" ? "the space you're in" : name}`,
        `✓ çalışma alanı: ${name === "current" ? "bulunduğun alan" : name}`,
      ),
    );
    return;
  }
  if (cmd === "container") {
    const name = rest.join(" ").trim();
    if (!name)
      throw new Error(
        L("Use: geckobridge config container <name>|off", "Kullanım: geckobridge config container <ad>|off"),
      );
    writeConfig({ ...config, container: name === "off" ? null : name });
    console.log(
      L(
        `✓ container: ${name === "off" ? "off (agent tabs use your logins unless asked otherwise)" : name}`,
        `✓ container: ${name === "off" ? "kapalı (ajan sekmeleri, aksi istenmedikçe senin girişlerini kullanır)" : name}`,
      ),
    );
    return;
  }
  if (cmd === "site") {
    const [action = "list", ...values] = rest;
    const edits: Record<string, ["blocklist" | "allowlist", boolean]> = {
      block: ["blocklist", true],
      unblock: ["blocklist", false],
      allow: ["allowlist", true],
      disallow: ["allowlist", false],
    };
    if (action === "mode") {
      const mode = values[0];
      if (mode !== "blocklist" && mode !== "allowlist")
        throw new Error("Use: geckobridge config site mode blocklist|allowlist");
      config.sites.mode = mode;
      writeConfig(config);
    } else if (action === "rule") {
      const [domain, rule] = values;
      if (values.length !== 2 || (rule !== "ask" && rule !== "auto" && rule !== "clear"))
        throw new Error("Use: geckobridge config site rule <domain> ask|auto|clear");
      const host = normalizeDomain(domain);
      if (rule === "clear") delete config.sites.overrides[host];
      else config.sites.overrides = { ...config.sites.overrides, [host]: rule };
      writeConfig(config);
    } else if (Object.hasOwn(edits, action)) {
      if (!values.length) throw new Error("At least one site domain is required.");
      const [list, add] = edits[action];
      const domains = values.map(normalizeDomain);
      const kept = config.sites[list].filter((d) => !domains.includes(d));
      config.sites[list] = add ? [...kept, ...domains] : kept;
      writeConfig(config);
      if (config.sites.mode !== list)
        console.log(
          L(
            `Note: the ${list} doesn't apply now; switch with: config site mode ${list}`,
            `Not: ${list} şu an geçerli değil; geçmek için: config site mode ${list}`,
          ),
        );
    } else if (action !== "list")
      throw new Error(
        "Use: geckobridge config site [list] | mode blocklist|allowlist | block|unblock|allow|disallow <domain>…",
      );
    printSites(config.sites);
    console.log(`browser: ${config.browser ?? "(automatic)"}${config.profile ? ` / ${config.profile}` : ""}`);
    return;
  }
  throw new Error(L(`Unknown config command: ${cmd}`, `Bilinmeyen config komutu: ${cmd}`));
}
