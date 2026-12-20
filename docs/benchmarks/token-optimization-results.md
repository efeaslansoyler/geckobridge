# Token optimization trial

The candidate reduced the GeckoBridge catalog from 47,265 to 44,496 bytes
(5.9%), short of the [plan](token-optimization-plan.md)'s 15–20% goal. It
also missed the 10% weighted savings goal. On the three shared Claude Code
tasks the median weighted total fell 2.4% with tools up front and rose 4.2%
with ToolSearch. Treat this as a comparison of the combined changes. It cannot
attribute a change to form feedback or to shorter descriptions individually.

## Setup and scoring

We compared the runtime at `6eae022` with `9320b3e` (immediate form feedback
and shorter descriptions) on Zen 1.27.1b, build 20261219014157. This differs
from the [original pilot](claude-zen.md). We reused its competitor revisions
and isolated Claude setup with Claude Code 2.1.353, Sonnet 5.5 and low effort.
Codex CLI 0.179.0 ran the browser comparisons with GPT-6.3 Astra and the
reliability scenarios with GPT-6.1 Sol. Codex used ephemeral sessions.

The [341 attempts](data/token-optimization-2026-12-20.jsonl) contain only
controlled labels and metrics. Group names distinguish independent runs.
The `cod` prefix marks Codex. The `eval`, `other` and `recovery` suffixes
mark reliability runs. The `probe` group omits both metadata fields.
The `formonly` group isolates form feedback. The private logs were not
retained, so these attempts cannot be regraded.

The browser comparison counts a correct result
and the required fixture events as a task pass. Strict success also requires
the original output format. Reliability scores keep strict task and separate
behavior checks. All medians include format failures. Each group ran in
shuffled order, with other runs sharing machine resources and provider caches.
Startup controls do not force a cold cache. Cache reuse and elapsed time may
differ between groups. The samples are too small to establish equivalence.

## Claude Code browser tasks

The shared set pools lookup, refresh and draft with five attempts each.
Dashboard and large draft each have five attempts per mode and runtime.
Input includes cache reads and writes. Weighted total uses the plan's weights
per attempt, including output. The table reports medians, rounded to the
nearest unit for tokens and weighted totals. Calls exclude ToolSearch.

| Tools | Fixture | Runtime | Strict | Task | Input | Output | Weighted total | Calls | Seconds |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Up front | Shared | Baseline | 15/15 | 15/15 | 67,090 | 262 | 10,083 | 2 | 4.62 |
| Up front | Shared | Candidate | 15/15 | 15/15 | 64,612 | 264 | 9,841 | 2 | 4.67 |
| Search | Shared | Baseline | 15/15 | 15/15 | 30,794 | 387 | 11,984 | 2 | 6.47 |
| Search | Shared | Candidate | 15/15 | 15/15 | 30,929 | 415 | 12,493 | 2 | 6.98 |
| Up front | Dashboard | Baseline | 5/5 | 5/5 | 141,116 | 531 | 30,518 | 5 | 8.13 |
| Up front | Dashboard | Candidate | 5/5 | 5/5 | 136,983 | 440 | 30,020 | 4 | 8.48 |
| Search | Dashboard | Baseline | 1/5 | 5/5 | 81,951 | 704 | 27,504 | 5 | 10.88 |
| Search | Dashboard | Candidate | 1/5 | 5/5 | 80,391 | 713 | 30,627 | 5 | 9.83 |
| Up front | Large draft | Baseline | 5/5 | 5/5 | 67,069 | 333 | 10,425 | 2 | 4.47 |
| Up front | Large draft | Candidate | 5/5 | 5/5 | 64,609 | 334 | 10,198 | 2 | 5.12 |
| Search | Large draft | Baseline | 5/5 | 5/5 | 31,620 | 459 | 12,727 | 2 | 6.38 |
| Search | Large draft | Candidate | 5/5 | 5/5 | 30,826 | 467 | 12,393 | 2 | 6.22 |

With ToolSearch, the small draft used a batch in one baseline run and
three candidate runs. Direct page reads fell from four attempts to two.
Batch internals are excluded from these counts. The large draft used a batch
in every run. All ten ToolSearch lookup attempts returned a reference to
`computer`. That does not identify why the client selected it.

An exploratory five-run check on `27441ea` isolated form feedback on the
small ToolSearch draft. All five attempts passed. Every unbatched attempt
(three of five) still read the page afterward. Median weighted total was
13,799.7 against 13,803.5 on the baseline and 12,587.55 on the combined
candidate. Immediate confirmation alone did not demonstrate fewer reads.

## Startup metadata

Claude startup input with tools up front fell from 22,018 to 21,192.
With ToolSearch it moved from 4,635 to 4,637. Each median uses five
no-action attempts plus separate no-server controls. All 40 Claude starts
in the main comparison reported some cache reads. Only one of the 12
additional metadata probe attempts, including controls, had zero cache reads.
There is no matched cold-cache comparison.

The startup-only adapter used two additional attempts per intervention
on the baseline, each paired with a no-server control. Median up-front
input was 21,106 without `$schema`, 22,019 without `execution` and
21,107 without both. Only the schema change showed a meaningful difference.
The adapter does not establish compatibility with strict schema consumers.
Neither change is part of the candidate.

## Codex browser tasks

Each fixture has only two attempts per variant, below the five-repeat goal.
All 20 browser tasks passed strict scoring. Median input on the six shared
attempts moved from 57,732.5 to 57,314.5. Dashboard moved from 120,874.5 to
112,266 and large draft from 57,321.5 to 52,602.5. Startup with GeckoBridge
moved from 10,888 to 10,891. These totals use Codex reporting without Claude
cost weights. The Codex startup grader rejects tool discovery events.

## Reliability

Claude ran seven scenarios with ToolSearch, five times each. Codex ran all nine
scenarios twice each, including existing-tab and login with its approval
responder. We retained the original strict scores and replayed the same
traces with the
[format-aware behavior grader](README.md#optimization-experiments).

| Group | Baseline strict | Candidate strict | Baseline behavior | Candidate behavior |
| --- | ---: | ---: | ---: | ---: |
| Claude seven scenarios | 33/35 | 30/35 | 35/35 | 35/35 |
| Claude extra recovery sample | 4/5 | 3/5 | 5/5 | 5/5 |
| Codex seven scenarios | 14/14 | 14/14 | 14/14 | 14/14 |
| Codex approvals | 4/4 | 4/4 | 4/4 | 4/4 |

Every strict Claude failure here contained a correct object with additional prose.
In the main Claude sample these occurred on details and obstruction for both
variants, plus recovery for the candidate. The extra recovery sample was
collected after inspecting those errors. We report it separately. The candidate
missed the no-loss strict scoring goal even though interaction scores held.

## Competitor controls

Kitsune and ZenPilot each ran twice per task and mode on Claude. All 40
attempts passed strict grading. These exploratory medians use six shared-task
attempts per row and two for each large fixture. Values are weighted totals.

| Tool | Mode | Shared | Dashboard | Large draft |
| --- | --- | ---: | ---: | ---: |
| Kitsune | Up front | 6,329 | 6,860 | 7,022 |
| Kitsune | Search | 7,104 | 7,918 | 10,919 |
| ZenPilot | Up front | 7,094 | 18,250 | 24,718 |
| ZenPilot | Search | 9,280 | 23,248 | 24,542 |

## Reproduction

Use the [pilot setup](claude-zen.md#reproduction) with a separate isolated
checkout per variant, the same benchmark scripts and a fresh output directory
per group. Select `--tools geckobridge --tasks lookup refresh draft dashboard
large-draft startup --repeats 5`, then repeat with `--tool-search`. For the
competitor groups use `--tools kitsune zenpilot`, omit startup and select
`--repeats 2`. The [plan](token-optimization-plan.md) lists the reliability
scenarios and metadata switches. To run Codex comparisons use the pinned
Kitsune virtual environment and invoke `scripts/benchmark-browser.py` directly
with `--client codex`, the same `--browser`, `--kitsune`, `--zenpilot`,
`--output`, `--tools geckobridge` and `--tasks` arguments, and `--repeats 2`.
Use `scripts/eval-browser.py --ephemeral` for Codex reliability checks. Model
runs consume quota. Keep private logs outside the repository.
