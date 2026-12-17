// why: Without a pinned socket a check finds the browser the user works in.
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const { XDG_RUNTIME_DIR: runtime, GECKOBRIDGE_SOCKET: socket } = process.env;
const own =
  process.platform === "win32"
    ? path.resolve(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "geckobridge", "runtime")
    : process.getuid
      ? `/run/user/${process.getuid()}`
      : undefined;
if (
  !runtime ||
  !socket ||
  (own && path.resolve(runtime) === path.resolve(own)) ||
  path.resolve(socket) !== path.resolve(runtime, "geckobridge.sock") ||
  !existsSync(socket)
) {
  console.error(
    "This check opens tabs and changes settings, so it runs only in a sandbox: node scripts/sandbox.ts up, then source the env file it prints.",
  );
  process.exit(1);
}
