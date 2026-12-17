import { readConfig } from "./config-file.ts";

function language() {
  try {
    const { language } = readConfig();
    if (language !== "auto") return language;
  } catch {
    // why: The CLI must still be able to diagnose or reset an invalid config.
  }
  return (process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || "").toLowerCase();
}
export const turkish = language().startsWith("tr");
export const L = (en: string, tr: string) => (turkish ? tr : en);
