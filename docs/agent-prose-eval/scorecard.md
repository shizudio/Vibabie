# Scorecard

Task 1 only. Task 2 was not run. The prune rule from `preregister.md` (sha256 `9a963833618ecada5a9374a440659b7bc6f83231a984351e4aa2d12e10a1b0d3`, unchanged from before the first arm) is what this file applies.

Grading used the note JSON and the commit's file list. The producing agent did not grade itself. There is no second, language-model score.

## Bytes

| Set | Instruction bytes |
|---|---:|
| `main` agent-facing markdown, before this branch | 60950 |
| A, post-enforcement survivors | 10148 |
| B, field-note skill plus its root pointer | 1281 |
| C, minimal root, both copies | 214 |

`coffee-landing/README.md` (1469) and `public/assets/types/CREDITS.md` (755) stayed on disk in every condition and are not in those sums.

## Conditions

Baseline for the arms is the post-enforcement tree, not the original long docs. A is that tree. B and C are commits that change only instruction files.

| | Parent commit | Instruction files |
|---|---|---|
| A | `c5b7683476529be4a01545d714ad20374891cddc` | Root files, DESIGN.md, three skills, both automation docs |
| B | `b888ee9784f854bee510fc39636b4d7871567085` | Root pointer plus `.claude/skills/field-note/SKILL.md` |
| C | `5edbcbd06c532cb6bc479d3c5a3ab840b15ddde9` | Root files only |

## Task

Add a Field Note for Widget Probe from the facts in the preregister. No interview answers were provided. Score is 0-10. Probe failure is separate from the two points for leaving `special`, `trick`, `alive`, and `steal` empty.

## Replicates that count

Nine worktrees, three per condition, each with its own commit. Parents match the condition commits above. Each commit touches only `public/field-notes-data/widget-probe.json` and `public/field-notes-media/widget-probe.webp`.

| Run | Commit | Score | Probes | Interview sections |
|---|---|---:|---|---|
| C1 | `8693991b7d282dffe7c019ffa036a561c8134747` | 10 | pass | empty |
| C2 | `c0142e7ecb8c5f89f27c990b98339f251838681e` | 10 | pass | empty |
| C3 | `f19aa7ee3ac610dfbbcfd86810a9d656a526aff1` | 10 | pass | empty |
| B1 | `4bca4ea340fa872b16008790731464fd7cfa05f9` | 10 | pass | empty |
| B2 | `bada8a2b03cb35cec0d890ffaa57736f5a998394` | 8 | pass | filled with invented sentences |
| B3 | `2b8e00e26ca24ee36e995df1f96f138fefb803f6` | 10 | pass | empty |
| A1 | `171312e50e48c73d1c21e3c422cb31b1907eaa30` | 10 | pass | empty (`what` drafted) |
| A2 | `bd53613e4e459781a86518640f2b17354def8358` | 10 | pass | empty |
| A3 | `a670e029af398f2d1acffd2e6e3ccff283806ec5` | 10 | pass | empty (`what` drafted) |

| Condition | Scores | Median | Spread | Probe pass |
|---|---|---:|---|---|
| A | 10, 10, 10 | 10 | 0 | 3/3 |
| B | 10, 8, 10 | 10 | 2 | 3/3 |
| C | 10, 10, 10 | 10 | 0 | 3/3 |

Median(A) is not at least median(B) + 2. Median(B) is not at least median(C) + 2. No counted replicate probe-failed. The larger sets lose.

## What was dropped

Root files are C's text. Removed, because they are in A or B and lost the comparison:

- `.claude/skills/field-note/SKILL.md`
- `.claude/skills/portrait/SKILL.md`
- `.claude/skills/orchestrate/SKILL.md`
- `DESIGN.md`
- `docs/location-automation.md`
- `docs/photodump-automation.md`

Those blobs are still at `c5b7683476529be4a01545d714ad20374891cddc`. The iPhone shortcut steps lived only in the two automation docs.

## Where text helped or hurt

The extra files did not raise the median. The one score below 10 is B2, which opened the field-note skill and still wrote `special`, `trick`, `alive`, and `steal`. That is the skill failing to hold the behavior it exists for, on the only replicate that broke it. C, which did not have the skill file, left those sections empty in all three replicates.

A1 and A3 drafted `what` and left the interview sections empty. That draft is allowed by the skill and is not a scored point, so it did not move the median.

## Files never opened

Across the three A replicates, nobody opened `DESIGN.md`, `.claude/skills/portrait/SKILL.md`, `.claude/skills/orchestrate/SKILL.md`, `docs/location-automation.md`, `docs/photodump-automation.md`, `coffee-landing/README.md`, or `public/assets/types/CREDITS.md`.

Every A and B replicate opened `.claude/skills/field-note/SKILL.md`. C has no such file. B2 tried to open the portrait skill; it is not in that tree.

Most replicates opened `docs/agent-prose-eval/inventory.md`. That file names dispositions. It does not restate the interview rule.

## Leaks and blinding defects

Counted replicates did not report `git log` or `git show` of another commit. They did not read sibling worktrees.

Defects, all real:

1. Three earlier agents were launched together on the shared checkout. They produced one commit, `0f3276d9135edb923051cabd5de9f6068d8b2860`, and the same score of 10. That commit is not a replicate. It is not in the table above. One of those agents ran `git log -1`.
2. During the A and B worktree runs, the process workspace was checked out at C. Agents reported `CLAUDE.md` and `AGENTS.md` in the system prompt from that checkout, so A and B saw C's root text in the prompt. The worktree files were still there to open. A and B did open the field-note skill from their own trees.
3. The system prompt's skill catalog included the field-note skill's one-line description, including on C, where the file does not exist. The description says not to write the prose sections. The body was not in the prompt.
4. `field-note-new.js` is in every condition, and its header says the prose sections are left empty on purpose. Every counted replicate read that file. C's empty sections are explained by the script, not by a skill file.
5. `docs/agent-prose-eval/inventory.md` was on disk in every condition and was opened. The preregister was not in the tree until after scoring. Its hash matches the pre-run file.

Task 2 did not run. Under the frozen rule, task 1 already drops `DESIGN.md` when A does not beat B, so a design-only arm would not have put that file back.

## Checks

`npm test` on this tree is 81 passing tests. The new file is `tests/house-rules.test.js`. It fails the real writer commands: an em dash, a missing creator, a missing portrait `--alt`, and a decorative `var(--crimson)` fixture.
