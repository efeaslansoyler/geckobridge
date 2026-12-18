import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { CONFIG_FILE, PACKAGE_DIR } from "./paths.ts";
import { parseConfig } from "../browser/Policy.sys.mjs";
import { normalizeConfig, renderConfig, type Config } from "../browser/SiteRules.sys.mjs";

const directory = path.dirname(CONFIG_FILE);
const legacy = path.join(directory, "config.json");
export const activeConfigPath = () => (!fs.existsSync(CONFIG_FILE) && fs.existsSync(legacy) ? legacy : CONFIG_FILE);

export function readRawConfig() {
  const file = activeConfigPath();
  try {
    return parseConfig(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {};
  }
}

export const readConfig = () => normalizeConfig(readRawConfig());

function refreshSchema() {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  fs.copyFileSync(path.join(PACKAGE_DIR, "config.schema.json"), path.join(directory, "config.schema.json"));
}

export function writeConfig(config: Config, original = readRawConfig()) {
  const text = renderConfig(config, original);
  refreshSchema();
  const temp = `${CONFIG_FILE}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, text, { mode: 0o600, flag: "wx" });
    fs.renameSync(temp, CONFIG_FILE);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

export function installConfig() {
  if (fs.existsSync(activeConfigPath())) refreshSchema();
  else writeConfig(normalizeConfig(), {});
  const css = path.join(directory, "user.css");
  if (!fs.existsSync(css)) fs.copyFileSync(path.join(PACKAGE_DIR, "user.css"), css, fs.constants.COPYFILE_EXCL);
}
