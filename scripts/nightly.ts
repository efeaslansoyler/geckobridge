import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";

const before = process.argv[2];
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });
const changed = git("diff", "--no-renames", "--name-only", "-z", before, "HEAD").split("\0");

function inputs(ref: string) {
  const pkg = JSON.parse(git("show", ref + ":package.json"));
  const lock = JSON.parse(git("show", ref + ":package-lock.json"));
  const dependencies = Object.entries(lock.packages).filter(
    ([name, entry]) => name && (!(entry as { dev?: boolean }).dev || name === "node_modules/typescript"),
  );
  return [
    pkg.bin,
    pkg.files,
    pkg.engines,
    pkg.dependencies,
    pkg.scripts.build,
    pkg.scripts.prepublishOnly,
    dependencies,
  ];
}

const code = changed.some(
  (file) => /^(src|browser|skills)\//.test(file) || file === "tsconfig.json" || file === "config.schema.json",
);
const metadata = changed.some((file) => file === "package.json" || file === "package-lock.json");
console.log(code || (metadata && !isDeepStrictEqual(inputs(before), inputs("HEAD"))) ? "publish" : "skip");
