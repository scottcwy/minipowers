# Workflow V2 Writing-Plans RED Evidence

**Date:** 2026-07-11  
**Status:** Reproduced pre-V2 cost evidence  
**Scope:** Narrowly supports Task 3 changes to `writing-plans`; does not support broad router changes.

## Scenario

Two fresh pre-V2 runs were asked to plan the same tiny feature: add one exported `clamp(value, min, max)` function and focused tests by modifying only `src/math.js` and `test/math.test.js`.

Both plans were correct and did not modify implementation. Both nevertheless duplicated the complete test file and complete implementation in the plan, then added mandatory commit/handoff boilerplate for a one-function, two-file change.

## Preserved measurements

| Run | Committed artifact | Historical workspace provenance | Lines | Words | Bytes | SHA-256 |
|---|---|---|---:|---:|---:|---|
| 1 | `tests/workflow-v2/evidence/writing-plans-task-3/red-plans/run1-clamp.md` | `/Users/macbookpro/Desktop/Codex/Skills/.workflow-v2-red/plan-run-1/docs/superpowers/plans/clamp.md` | 111 | 539 | 3668 | `49a0fde3ee9f91685aa599f3753b27d26742257ef8c53b5b8bb8c8d5db9d4391` |
| 2 | `tests/workflow-v2/evidence/writing-plans-task-3/red-plans/run2-clamp.md` | `/Users/macbookpro/Desktop/Codex/Skills/.workflow-v2-red/plan-run-2/docs/superpowers/plans/clamp.md` | 124 | 547 | 3663 | `1e5f07b8e281ff814916f44e79f57dc424d7fddc2e95e27228c0680c6928f1aa` |

Reproduce the measurements from the committed copies:

```text
wc -l -w -c tests/workflow-v2/evidence/writing-plans-task-3/red-plans/*.md
shasum -a 256 tests/workflow-v2/evidence/writing-plans-task-3/red-plans/*.md
```

Per-run RED and GREEN planner provenance is recorded in
`tests/workflow-v2/evidence/writing-plans-task-3/manifest.json`. Values not
captured at run time are `null` and explicitly listed in each record's
`unavailable_fields`; they are not reconstructed from later summaries.

## Observable cost finding

- Median length across the two runs: 117.5 lines, 543 words, 3665.5 bytes.
- Each plan repeats complete code that the implementation agent would write again.
- Each plan mandates commit and task-handoff ceremony despite one tightly coupled implementation task.
- Token telemetry is unavailable, so no token count is estimated.

## Decision gate

This repeated measured artifact cost justifies a narrow Task 3 experiment: replace complete-code duplication and mandatory micro-task boilerplate with the approved contract-shaped plan fields while preserving interfaces, acceptance, and exact verification commands.

Current authoritative F01 and clarified S01 behavior runs pass. They do not reproduce a router failure. Therefore this evidence does not justify broad Task 2 router behavior changes; Task 2 must pause or narrow to non-behavioral structural cleanup until another routing scenario produces reproducible failure evidence.
