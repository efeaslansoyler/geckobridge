import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OPERATIONS } from "../browser/Policy.sys.mjs";
import { configSchema, normalizeConfig } from "../browser/SiteRules.sys.mjs";
import { TOOLS } from "../dist/tools.js";
import { headingSlug } from "./support/wiki.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => fs.readFileSync(path.resolve(root, file), "utf8");

function eachWiki(name, run) {
  for (const dir of ["wiki", "wiki-tr"])
    test(name + " (docs/" + dir + ")", () => run((file) => read("docs/" + dir + "/" + file + ".md")));
}

test("local Markdown links resolve to files, directories and headings", () => {
  const files = [
    ...fs.readdirSync(root),
    ...fs.readdirSync(path.join(root, "docs"), { recursive: true }).map((f) => path.join("docs", f)),
  ];
  const broken = [];
  for (const file of files.filter((f) => f.endsWith(".md"))) {
    const body = read(file).replace(/^```[^]*?^```/gm, "");
    for (const [, link] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/i.test(link)) continue;
      const [name, anchor] = link.split("#");
      const target = name ? path.resolve(root, path.dirname(file), name) : path.resolve(root, file);
      if (!fs.existsSync(target)) {
        broken.push(file + " → " + link);
      } else if (anchor && target.endsWith(".md")) {
        const text = read(target);
        const headings = Array.from(text.matchAll(/^#+ (.+)$/gm), ([, title]) => headingSlug(title));
        if (!headings.includes(anchor) && !text.includes('name="' + anchor + '"')) broken.push(file + " → " + link);
      }
    }
  }
  assert.deepEqual(broken, []);
});

eachWiki("wiki lists the schema defaults and uses valid configuration examples", (wiki) => {
  const settings = wiki("configuration/settings");
  const defaults = {};
  function visit(properties, prefix = "") {
    for (const [key, field] of Object.entries(properties)) {
      if (key === "$schema") continue;
      if (field.properties) visit(field.properties, prefix + key + ".");
      else defaults[prefix + key] = typeof field.default === "string" ? field.default : JSON.stringify(field.default);
    }
  }
  visit(configSchema.properties);
  const rows = Array.from(settings.matchAll(/^\| `([^`]+)` \| `([^`]+)` \|/gm), ([, key, value]) => [key, value]);
  assert.deepEqual(Object.fromEntries(rows), defaults);
  for (const [, json] of settings.matchAll(/```json\r?\n([^]*?)```/g)) {
    const { $schema, ...example } = JSON.parse(json);
    const normalized = normalizeConfig(example);
    for (const key of Object.keys(example)) assert.deepEqual(normalized[key], example[key]);
  }
});

eachWiki("wiki permission decisions match both interactive templates", (wiki) => {
  const rows = wiki("reference/permissions").matchAll(/^\| `([^`]+)` \| (\w+) \| (\w+) \|/gm);
  assert.deepEqual(
    Object.fromEntries(Array.from(rows, ([, key, auto, ask]) => [key, { auto, ask }])),
    Object.fromEntries(Array.from(OPERATIONS, ([key, { auto, ask }]) => [key, { auto, ask }])),
  );
});

eachWiki("wiki tool tables include the MCP tools and Codex session binding", (wiki) => {
  const tools = wiki("reference/tools");
  const names = tools
    .split("\n")
    .filter((line) => line.startsWith("| `"))
    .flatMap((line) => Array.from(line.split("|")[1].matchAll(/`([^`]+)`/g), ([, key]) => key));
  assert.deepEqual(names.sort(), [...TOOLS.map((tool) => tool.name), "connect_session"].sort());
});

eachWiki("wiki theme reference matches the installed CSS starter", (wiki) => {
  const tokens = read("user.css").match(/--geckobridge-[\w-]+/g);
  const rows = wiki("customization/themes").matchAll(/^\| `(--geckobridge-[\w-]+)`/gm);
  assert.deepEqual(Array.from(rows, ([, key]) => key).sort(), tokens.sort());
});
