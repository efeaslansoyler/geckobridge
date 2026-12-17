import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { countUnexplainedComments } from "./support/comments.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const paths = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "src", "browser", "scripts", "test"],
  { cwd: root, encoding: "utf8" },
);

for (const file of [...new Set(paths.split("\0"))].sort()) {
  if (!/\.(?:ts|mjs|js)$/.test(file) || file.startsWith("browser/vendor/")) continue;
  const sourceFile = join(root, file);
  if (!existsSync(sourceFile)) continue;
  const count = countUnexplainedComments(readFileSync(sourceFile, "utf8"), file);
  if (count > 0) {
    console.error(`${file}: ${count} comments without // why:`);
    process.exitCode = 1;
  }
}
