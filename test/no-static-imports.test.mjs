import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../browser/", import.meta.url));

function* modules(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* modules(full);
    else if (entry.name.endsWith(".sys.mjs")) yield full;
  }
}

test("browser modules never use static imports, which would bypass the versioned reload", () => {
  const found = [];
  for (const file of modules(root)) {
    const lines = fs.readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      if (/^\s*import\s*(?![(.])/.test(line) || /^\s*export\s[^=(]*\sfrom\s/.test(line))
        found.push(`${path.relative(root, file)}:${index + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(found, [], "load helpers through load() in main.js or the actor's versioned loader (ADR-0001)");
});
