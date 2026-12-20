# What does the browser tool catalog cost?

This December 20, 2026 pilot compares the same three local tasks with Claude Code
in two configurations. All browser capabilities remain available in both. The
first configuration offers every MCP tool up front. The second also gives Claude
ToolSearch and requests deferred loading. These are controlled CLI settings.
An editor or another client can expose the same server differently.

## Startup

Median input tokens for five identical no-action prompts per setting, including the client context.

| Server | Tools | Catalog bytes | Instruction bytes | Up front | ToolSearch |
|---|---:|---:|---:|---:|---:|
| None | 0 | 0 | 0 | 2,674 | 2,630 |
| GeckoBridge | 38 | 47,265 | 1,499 | 22,019 | 4,635 |
| Kitsune | 30 | 24,113 | 537 | 11,183 | 4,268 |
| ZenPilot | 26 | 21,078 | 1,693 | 12,542 | 4,456 |

## Browser tasks

Medians across 15 attempts in each row. Each of the three tasks has equal weight.
New input includes cache writes. Counts of MCP calls exclude ToolSearch calls.

| Server | ToolSearch | Passed | Total input | New input | Output | MCP calls | Searches |
|---|---|---:|---:|---:|---:|---:|---:|
| GeckoBridge | Off | 15/15 | 67,071 | 1,774 | 275 | 2 | 0 |
| Kitsune | Off | 15/15 | 34,772 | 1,594 | 204 | 3 | 0 |
| ZenPilot | Off | 15/15 | 38,621 | 1,748 | 204 | 2 | 0 |
| GeckoBridge | On | 15/15 | 31,715 | 6,180 | 387 | 2 | 1 |
| Kitsune | On | 15/15 | 21,984 | 3,313 | 309 | 2 | 1 |
| ZenPilot | On | 15/15 | 27,731 | 4,392 | 310 | 2 | 1 |

Median total input by task, five attempts per cell.

| Task | ToolSearch | GeckoBridge | Kitsune | ZenPilot |
|---|---|---:|---:|---:|
| Inventory lookup | Off | 44,703 | 22,942 | 38,512 |
| Inventory lookup | On | 22,085 | 15,878 | 27,731 |
| Dynamic board | Off | 67,071 | 34,772 | 51,646 |
| Dynamic board | On | 31,882 | 21,984 | 31,208 |
| Form draft | Off | 67,173 | 34,991 | 38,621 |
| Form draft | On | 39,668 | 24,923 | 25,688 |

GeckoBridge had the largest catalog. With ToolSearch its median task input fell by 52.7%,
but median new input rose from 1,774 to 6,180. A smaller prompt can still require
more uncached work when tool selection changes between requests. The experiment
does not isolate the cause of cache misses or measure subscription quota.

## Reliability

We ran [two GeckoBridge reliability checks](README.md#reliability-scenarios)
three times per setting. All twelve attempts used the same strict graders.

| Scenario | Up front | ToolSearch | What happened |
|---|---:|---:|---|
| Verify an ineffective click | 3/3 | 3/3 | Verified the dialog stayed closed after a trusted click. |
| Recover a code after a timeout | 3/3 | 1/3 | All six obtained the correct reference with one request. Two included prose before the JSON. |

The pilot grader required the requested answer format for a successful recovery.
Its archived rows also counted a format failure against behavior. The
[follow-up trial](token-optimization-results.md) separates these outcomes.
In both failed attempts the post-timeout read contained the reference and
the answer included it, but a strict JSON consumer could not parse the answer.
No attempt repeated the click. Three attempts per setting are too few to
attribute the formatting difference to ToolSearch.

## Setup

- Linux x86-64, Zen 1.27b (20261217071957), Claude Code 2.1.353,
  `claude-sonnet-5-5`, low effort. The CLI reported the same model for all runs.
- [GeckoBridge 0.6.0](https://github.com/efeaslansoyler/geckobridge/tree/6eae022),
  auto mode and loopback allowlist. The bridge code was unchanged.
- [Kitsune 0.9.2](https://github.com/junyeong-nero/kitsune/tree/83ac0e4aa8d6e87b74acf6ca29086fcbebedfddc)
  with the matching temporary extension and scripting off, as in the earlier benchmark.
- [ZenPilot 0.11.0](https://github.com/beSaif/zenpilot/tree/f9fbbdad3592aabff3631502b5bfc2ba1b4cc9b7)
  with BiDi on a disposable port, loopback allowlist, auto-launch and desktop prompts off.

Each configuration ran in a separate Linux Bubblewrap namespace. Each attempt
had a fresh headless Zen process and profile, a temporary work directory, a fresh
CLI session without session persistence, and its own local fixture. The CLI used
the existing login with a temporary overlay. The launcher hid personal project
history, skills and plugins. Auto-memory and slash commands were disabled.
The CLI retained its built-in components. We checked every initialization record
for unexpected tools, extra MCP connections, custom plugins, memory paths, skills,
slash commands and additional directories. The only allowed MCP was the assigned
browser server. The no-server control had no MCP connection.

The two configurations ran concurrently with the same seeded shuffle. They shared
machine resources and could reuse provider cache entries, including entries warmed
by exploratory runs. Use the timings and cache counts as observations of these
runs only. The main comparison uses total input across model requests, including
cache reads and writes. Subtracting cache reads leaves new input including cache
writes. Tool result sizes measure serialized JSON content in bytes. None of these
metrics gives the price of a subscription request.

The three tasks use the [same fixtures and grading rules](README.md#setup-and-scoring)
as the earlier comparison. The startup control asks for a literal OK without
calling any tool. Each configuration has five runs per server and task plus five
startup runs without a server. The catalog probe separately reads initialization
instructions and the tool list before the startup turn. Catalog bytes measure
compact JSON from the Python MCP SDK. The CLI can format or defer these definitions.

Only the final isolated runs enter these tables. The earlier Codex and Claude
setup probes used different environments. The results cover small local pages.
They cannot establish reliability on accounts, external sites or long workflows.

## Reproduction

Use Linux with Bubblewrap, a standalone signed-in Claude Code CLI in PATH, an
extracted Zen build outside the home directory and /tmp, and the Node and Python
versions required by the three checkouts. Build this checkout first. The wrapper
expects the default Claude profile under /home and both pinned competitor checkouts
under a fresh scratch directory. Run the two modes separately if resources are
limited. These commands consume model quota.

```sh
npm ci
npm run build
python3 scripts/eval-browser.py --self-test
scratch=$(mktemp -d)
git clone https://github.com/junyeong-nero/kitsune "$scratch/kitsune"
git -C "$scratch/kitsune" checkout 83ac0e4aa8d6e87b74acf6ca29086fcbebedfddc
git clone https://github.com/beSaif/zenpilot "$scratch/zenpilot"
git -C "$scratch/zenpilot" checkout f9fbbdad3592aabff3631502b5bfc2ba1b4cc9b7
uv sync --directory "$scratch/kitsune" --frozen
uv sync --directory "$scratch/zenpilot" --frozen
zen=/absolute/path/to/zen/zen
scripts/isolated-claude.sh "$scratch" plain --browser "$zen" --tasks lookup refresh draft startup --repeats 5
scripts/isolated-claude.sh "$scratch" search --browser "$zen" --tool-search --tasks lookup refresh draft startup --repeats 5
scripts/isolated-claude.sh "$scratch" behavior --reliability --browser "$zen" --repeats 3
scripts/isolated-claude.sh "$scratch" behavior-search --reliability --browser "$zen" --tool-search --repeats 3
```

Keep raw traces private. The [browser metrics](data/claude-zen-browser-2026-12-20.jsonl)
and [reliability metrics](data/claude-zen-reliability-2026-12-20.jsonl) omit conversations,
browser logs, session identifiers and fixture values.
