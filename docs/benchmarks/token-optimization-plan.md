# GeckoBridge token optimization plan

See the [trial results](token-optimization-results.md) for measured outcomes and limitations.

Keep browser capabilities, consent and Chrome-compatible tool contracts intact.
Measure what an agent spends completing a task, including verification and recovery.
Treat the targets below as experiment goals. They are not measured savings.

## Baseline and decision rules

The [Claude Code pilot](claude-zen.md) used Sonnet 5.5 at low effort. All 90 shared
browser attempts passed. The three GeckoBridge tasks had these medians across
15 attempts per mode, calculated from the [attempts](data/claude-zen-browser-2026-12-20.jsonl).

| Claude Code mode | Startup input | Task input | Input excluding cache reads | Weighted input | Weighted total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Up front | 22,019 | 67,071 | 1,774 | 8,746 | 10,121 |
| ToolSearch | 4,635 | 31,715 | 6,180 | 10,523 | 12,492 |

Calculate weighted input per attempt as uncached input + 0.1 × cache reads +
1.25 × cache writes. Weighted total adds 5 × output. These illustrative weights
do not measure subscription quota. Warmed provider caches could carry over
between pilot attempts. Report cache reads and writes separately. Distinguish
observed zero-read starts from cache hits and avoid claims about cold starts
when provider cache state is unknown. Measure Codex separately using its own
usage fields. Do not apply Sonnet weights or infer Codex behavior from Claude.

Aim for 10% lower median weighted total on the shared tasks, 15–20% less compact
catalog JSON and 20% smaller large-page output at equal visible content.
Compare the same model, settings, fixture and client with at least five repeats
per cell. Report per-task results and failures, including infrastructure failures.
Require no loss of task or behavior passes on matched runs. Investigate differences
with a rerun and retain both samples. A small pilot cannot establish statistical
equivalence. Block any permission, secret-handling or compatibility regression.

## 0. Measure first

- Run the [isolated pilot](claude-zen.md#reproduction) with and without ToolSearch.
  Keep the three original tasks and startup for historical comparison. Add
  `--tasks dashboard large-draft` separately for long tables with a status mutation
  and a two-field draft. Report truncation and extra reads alongside result bytes.
- Inspect `search_queries` and `loaded_tools` before changing cross-references.
  Queries retain only known tool names and a small vocabulary. Loaded tools are
  explicit ToolSearch result references observed in the stream. An empty list
  is inconclusive. Keep raw traces and fixture values private.
- Compare `--tools geckobridge --tasks startup` against the same run with
  `--strip-metadata both` and, if warranted, `schema` and `execution` separately.
  This startup-only shim changes the advertised catalog in the test process.
  Check measured input first. Leave the shipped SDK metadata and validation
  bounds alone unless a client benefits and strict interoperability is verified.
- Use `--reliability --scenarios details recovery lookup wait download obstruction draft`
  with Claude. Run the same seven plus `existing-tab login` with Codex. The latter
  two need the Codex-bound approval responder. Separate task, interaction and
  JSON format scores. Add targeted cases for tools the shared tasks miss.

## 1. Reduce repeated calls

Compare immediate form confirmation against the original acknowledgment.
Never echo DOM contents. For eligible fields compare the requested and observed
values after input and change handlers. Keep secret fields opaque. Exercise
password transitions, transformed input, multiline content, extension panels and
an asynchronous revert. An immediate match cannot guarantee a later save.

In the pilot, two batched drafts used about 7,950 fewer input tokens than three
unbatched drafts. Most of that gap was cache reads. The runs do not establish
that a new acknowledgment would prevent a verification read. Measure reads,
batches and final field state. Test a clearer batch hint before considering
another tool.

## 2. Compress descriptions

Start with the argument-preservation tests from the earlier description trial.
Tighten `computer` while retaining action bindings, key syntax, durations and
cross-call behavior. Then examine `extensions` and common property descriptions
in small batches. Keep each tool usable when loaded alone. Preserve permission
rules, failure guidance, enums and parameters. Check each changed tool with
a relevant scenario. Do not split `computer` or add a multi-field tool.

Leave `connect_session` available until proxy identification and manual Codex
fallbacks are covered. Initialization instructions are chosen before tool listing.
Wire bytes alone cannot justify client-specific behavior.

## 3. Compact page reads

Keep the current format. The [large-table check](../../scripts/check-large-table.ts)
exercised a 150-row, seven-column table. An experimental one-line leaf
(`cell [ref_11] text="GeckoBridge"`) reduced the full tree from 67,474 to
62,064 characters. Estimated o200k token counts showed the tradeoff.

| Read | Existing | Experiment |
| --- | ---: | ---: |
| Full table | 24,546 | 23,643 |
| Default 50,000-character cap | 18,194 | 19,060 |
| Three changed cells, diff | 180 | 264 |
| Article | 3,164 | 3,104 |

The capped read fit 122 rows instead of 112. Its token count rose, as did
the cost of a small diff. The full-table reduction was only 3.7%. These are
local tokenizer estimates, separate from model usage. The experimental patch
is excluded. Keep the navigation header and frame-marker protection. Defer
automatic diff baselines and lower default limits until multi-read evidence
supports them.

## 4. Validate candidates

Run build, tests, typecheck, lint, formatting and matching isolated Gecko checks.
Repeat the shared tasks against GeckoBridge, Kitsune and ZenPilot, recording
revisions, client versions, latency, call counts, input breakdown, output and
success rates. Compare candidates independently before combining them.
Keep a change only when its measured benefit justifies its complexity.
