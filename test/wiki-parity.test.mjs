import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { headingSlug } from "./support/wiki.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const LANGUAGES = { en: "docs/wiki", tr: "docs/wiki-tr" };

// why: the product localizes these labels with L(en, tr), so the Turkish page quotes the Turkish label.
const LOCALIZED_SPANS = new Map([["<conversation> · <hint>", "<konuşma> · <ipucu>"]]);

const pagesOf = (dir) =>
  fs
    .readdirSync(path.join(root, dir), { recursive: true })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => file.endsWith(".md"))
    .sort();

const pages = { en: pagesOf(LANGUAGES.en), tr: pagesOf(LANGUAGES.tr) };
const shared = pages.en.filter((page) => pages.tr.includes(page));
const parsed = new Map();

function parse(lang, page) {
  const file = LANGUAGES[lang] + "/" + page;
  if (parsed.has(file)) return parsed.get(file);
  const blocks = [];
  const prose = fs
    .readFileSync(path.join(root, file), "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/^```(\w*)\n([^]*?)^```/gm, (_, language, body) => {
      blocks.push({ language, body });
      return "";
    });
  const sections = [{ level: 0, title: "(before the first heading)", lines: [] }];
  for (const line of prose.split("\n")) {
    const heading = /^(#{1,6}) (.+)$/.exec(line);
    if (heading) sections.push({ level: heading[1].length, title: heading[2], lines: [] });
    else sections.at(-1).lines.push(line);
  }
  const tables = [];
  let table = [];
  for (const line of sections.flatMap((section) => section.lines.concat(""))) {
    if (line.startsWith("|")) table.push(line);
    else if (table.length) {
      tables.push(table);
      table = [];
    }
  }
  const result = {
    file,
    lang,
    page,
    blocks,
    sections,
    headings: sections.slice(1),
    tables: tables.map((rows) => rows.map((row) => row.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).length)),
    images: Array.from(prose.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g), ([, src]) => src),
    links: Array.from(prose.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)\)/g), ([, link]) => link),
  };
  parsed.set(file, result);
  return result;
}

const pairs = () => shared.map((page) => [parse("en", page), parse("tr", page)]);

function difference(expected, actual) {
  const rest = [...actual];
  return expected.filter((item) => {
    const index = rest.indexOf(item);
    if (index >= 0) rest.splice(index, 1);
    return index < 0;
  });
}

test("every English wiki page has a Turkish page and the other way round", () => {
  const problems = [
    ...difference(pages.en, pages.tr).map(
      (page) => `${LANGUAGES.tr}/${page} is missing: translate ${LANGUAGES.en}/${page}`,
    ),
    ...difference(pages.tr, pages.en).map(
      (page) => `${LANGUAGES.tr}/${page} has no English page: add ${LANGUAGES.en}/${page} or delete the Turkish page`,
    ),
  ];
  assert.deepEqual(problems, []);
});

test("Turkish wiki pages keep the English heading structure", () => {
  const problems = [];
  for (const [en, tr] of pairs()) {
    const count = Math.max(en.headings.length, tr.headings.length);
    for (let i = 0; i < count; i++) {
      const [a, b] = [en.headings[i], tr.headings[i]];
      if (a?.level === b?.level) continue;
      const show = (heading) => (heading ? `${"#".repeat(heading.level)} ${heading.title}` : "no heading");
      problems.push(`${tr.file}: heading ${i + 1} should match English "${show(a)}" but is "${show(b)}"`);
      break;
    }
  }
  assert.deepEqual(problems, []);
});

test("Turkish wiki tables keep the English row and column counts", () => {
  const problems = [];
  for (const [en, tr] of pairs()) {
    for (let i = 0; i < Math.max(en.tables.length, tr.tables.length); i++) {
      const [a, b] = [en.tables[i], tr.tables[i]];
      const where = `${tr.file}: table ${i + 1}`;
      if (!a || !b) problems.push(`${where} ${a ? "is missing" : "has no English table"} in ${a ? tr.file : en.file}`);
      else if (a.length !== b.length)
        problems.push(`${where} should have ${a.length} rows like ${en.file}, found ${b.length}`);
      else {
        const row = a.findIndex((cells, j) => cells !== b[j]);
        if (row >= 0)
          problems.push(`${where} row ${row + 1} should have ${a[row]} cells like ${en.file}, found ${b[row]}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test("Turkish wiki pages show the same images", () => {
  // why: a Turkish screenshot may be saved as name.tr.png beside the English one.
  const normalize = (src) => src.replace(/\.tr(\.\w+)$/, "$1");
  const problems = [];
  for (const [en, tr] of pairs()) {
    const expected = en.images.map(normalize);
    const actual = tr.images.map(normalize);
    if (expected.join("\n") !== actual.join("\n"))
      problems.push(
        `${tr.file}: images should be [${en.images.join(", ")}] like ${en.file}, found [${tr.images.join(", ")}]`,
      );
  }
  assert.deepEqual(problems, []);
});

test("Turkish wiki pages link to the same targets and sections", () => {
  const problems = [];
  const headingsOf = (lang, page) => parse(lang, page).headings.map((heading) => headingSlug(heading.title));
  function resolve(source, link) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) return link;
    const [name, anchor] = link.split("#");
    const target = path.resolve(root, path.dirname(source.file), name || path.basename(source.file));
    const relative = path.relative(root, target).split(path.sep).join("/");
    const inWiki = Object.entries(LANGUAGES).find(([, dir]) => relative.startsWith(dir + "/"));
    if (!inWiki) return relative + (anchor ? "#" + anchor : "");
    const [lang, dir] = inWiki;
    const page = relative.slice(dir.length + 1);
    if (lang !== source.lang) {
      if (source.page === "README.md" && page === "README.md") return "language switch";
      problems.push(`${source.file}: link ${link} leaves the ${source.lang === "en" ? "English" : "Turkish"} wiki`);
      return link;
    }
    const index = anchor && fs.existsSync(target) ? headingsOf(lang, page).indexOf(anchor) : -1;
    return page + (anchor ? (index >= 0 ? ` section ${index + 1}` : "#" + anchor) : "");
  }
  for (const [en, tr] of pairs()) {
    const expected = en.links.map((link) => [resolve(en, link), link]);
    const actual = tr.links.map((link) => [resolve(tr, link), link]);
    const keys = (links) => links.map(([key]) => key);
    const missing = difference(keys(expected), keys(actual));
    const extra = difference(keys(actual), keys(expected));
    for (const key of missing)
      problems.push(`${tr.file}: missing a link matching English ${expected.find(([k]) => k === key)[1]} (${key})`);
    for (const key of extra)
      problems.push(`${tr.file}: link ${actual.find(([k]) => k === key)[1]} (${key}) has no counterpart in ${en.file}`);
  }
  assert.deepEqual(problems, []);
});

test("Turkish wiki code blocks keep the English commands and configuration", () => {
  const problems = [];
  // why: comments and `text` output are translated; commands, JSON, TOML and CSS must not be.
  const normalize = ({ language, body }) =>
    /^(sh|toml)$/.test(language)
      ? body
          .replace(/^[ \t]*#.*$|[ \t]+#.*$/gm, "")
          .replace(/\s+$/gm, "")
          .trim()
      : language === "text"
        ? ""
        : body.trim();
  for (const [en, tr] of pairs()) {
    const language = (blocks) => blocks.map((block) => block.language).join(", ");
    if (language(en.blocks) !== language(tr.blocks)) {
      problems.push(
        `${tr.file}: code blocks should be [${language(en.blocks)}] like ${en.file}, found [${language(tr.blocks)}]`,
      );
      continue;
    }
    en.blocks.forEach((block, i) => {
      if (normalize(block) !== normalize(tr.blocks[i]))
        problems.push(
          `${tr.file}: ${block.language} block ${i + 1} differs from ${en.file} (only comments and text output may be translated)`,
        );
    });
  }
  assert.deepEqual(problems, []);
});

test("Turkish wiki sections keep the English commands, keys and tool names", () => {
  const problems = [];
  const spans = (section) => Array.from(section.lines.join("\n").matchAll(/`([^`]+)`/g), ([, span]) => span);
  for (const [en, tr] of pairs()) {
    if (en.headings.length !== tr.headings.length) continue;
    en.sections.forEach((section, i) => {
      const expected = spans(section).map((span) => LOCALIZED_SPANS.get(span) ?? span);
      for (const span of difference(expected, spans(tr.sections[i])))
        problems.push(
          `${tr.file}: section "${tr.sections[i].title}" is missing \`${span}\` from "${section.title}" in ${en.file}`,
        );
    });
  }
  assert.deepEqual(problems, []);
});
