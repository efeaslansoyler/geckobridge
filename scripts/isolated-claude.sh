#!/usr/bin/env bash
# Linux only. Keep Zen and the MCP in the same PID namespace for listener validation.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
scratch=$(realpath "$1")
out=$2
shift 2
profile="$HOME/.claude"
[[ "$HOME" == /home/* && "${CLAUDE_CONFIG_DIR:-$profile}" == "$profile" ]] || exit 2
[[ "$scratch" == /tmp/* && "$out" =~ ^[a-zA-Z0-9_-]+$ ]] || exit 2
umask 077
mkdir "$scratch/$out"
args=(
  --die-with-parent --unshare-pid --ro-bind / / --proc /proc --dev /dev
  --tmpfs /tmp --tmpfs "$HOME" --overlay-src "$profile" --tmp-overlay "$profile"
  --ro-bind "$(realpath "$(command -v claude)")" "$HOME/bin/claude"
  --ro-bind-try "$HOME/.local/share/uv/python" "$HOME/.local/share/uv/python"
  --ro-bind "$root" "$root" --chdir /tmp
  --setenv PATH "$HOME/bin:$PATH"
  --setenv BENCHMARK_REVISION "$(git -C "$root" rev-parse HEAD)"
  --ro-bind "$scratch/kitsune" "$scratch/kitsune"
  --ro-bind "$scratch/zenpilot" "$scratch/zenpilot"
  --bind "$scratch/$out" "$scratch/$out"
)
for dir in "$profile"/*/; do
  [[ ! -L "${dir%/}" ]] || continue
  args+=(--tmpfs "${dir%/}")
done
for file in CLAUDE.md CLAUDE.local.md AGENTS.md settings.json settings.local.json; do
  if [[ -f "$profile/$file" && ! -L "$profile/$file" ]]; then
    args+=(--ro-bind /dev/null "$profile/$file")
  fi
done
script=benchmark-browser.py
options=(--kitsune "$scratch/kitsune" --zenpilot "$scratch/zenpilot")
if [[ ${1:-} == --reliability ]]; then
  shift
  script=eval-browser.py
  options=(--scenarios details recovery --jobs 1)
fi
exec bwrap "${args[@]}" "$scratch/kitsune/.venv/bin/python" "$root/scripts/$script" \
  --client claude "${options[@]}" --output "$scratch/$out/run" "$@"
