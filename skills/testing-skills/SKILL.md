---
name: testing-skills
description: Use when creating or revising behavior-shaping skills whose correctness depends on agents following instructions consistently, especially discipline-enforcing, branching, ambiguous, or high-impact workflows. Not for metadata-only edits, routine packaging, or simple reference updates.
---

# Testing Skills

Prove that a skill changes agent behavior as intended. This skill owns behavioral evidence, not package construction or workflow architecture.

## Boundaries

- Use `skill-creator` for scaffolding, metadata, resources, and structural validation.
- Use `multithreaded-system-skill-writer` to design multi-agent modules, routing, batches, evidence rules, and synthesis.
- Use this skill when the result depends on agents choosing, sequencing, formatting, or refusing actions correctly under realistic conditions.

Do not use this workflow for display metadata, file moves, deterministic scripts covered by ordinary tests, or reference-only edits unless a real retrieval or application failure has been observed.

## Workflow

### 1. Define the Behavior Contract

Write the observable contract before editing:

| Field | Question |
|---|---|
| Trigger | When must the skill activate? |
| Required behavior | What must the agent do? |
| Forbidden behavior | What must it avoid? |
| Completion evidence | What proves success? |
| Non-goals | What must remain unchanged? |

Classify the suspected failure: rule skipped under pressure, wrong output shape, missing required element, incorrect conditional branch, or unstable interpretation.

### 2. RED: Establish a Baseline

Run a realistic fresh-context scenario without the proposed guidance. Preserve the raw prompt and output. Include a no-guidance control.

If the control does not exhibit the suspected failure, stop. Do not add instructions for a problem you cannot reproduce.

### 3. Match Guidance to the Failure

| Failure | Preferred correction |
|---|---|
| Rule skipped under pressure | Explicit rule plus counters to observed rationalizations |
| Wrong output shape | Positive output contract or example |
| Required element omitted | Required field or template slot |
| Wrong conditional behavior | Observable predicate and branch contract |
| Multi-stage drift | Stage entry, exit, ownership, and recovery conditions |

Write the smallest change that addresses observed evidence. Do not duplicate `skill-creator` conventions or restate an orchestrator design.

### 4. GREEN: Re-run the Same Scenario

Use a fresh context with the revised skill. The original failure must disappear for the intended reason. Compare decisions and artifacts, not explanations alone.

### 5. Test Variations

- Standard behavior change: test the baseline case plus nearby edge and counter-example cases.
- Wording-sensitive or high-impact rule: use the micro-test contract below.
- Discipline-enforcing rule: add combined pressure scenarios. Read [references/testing-methods.md](references/testing-methods.md).
- Branching workflow: cover each route, missing input, stage transition, failure path, retry, and recovery.

Different interpretations across repetitions are a failure signal. Tighten the contract before adding more prose.

#### Micro-Test Contract

For wording-sensitive guidance:

1. Run one isolated fresh-context sample per call using the full realistic host context.
2. Include a no-guidance control. If it does not fail, stop.
3. Run at least five repetitions for each wording variant.
4. Manually inspect every flagged result; quoted examples and template echoes can create false positives.
5. Treat variance as a result: divergent interpretations mean the wording is not binding.

Micro-tests compare wording efficiently. They do not replace full pressure scenarios for discipline-enforcing skills.

### 6. REFACTOR and Verify

Capture new loopholes or rationalizations verbatim, revise minimally, and repeat until behavior converges. Re-run affected scenarios after every change.

Finish only when:

- baseline failures now pass;
- counter-examples do not over-trigger the skill;
- unrelated behavior remains unchanged;
- structural validation from `skill-creator` passes;
- residual uncertainty is recorded.

## Evaluation Integrity

Use fresh agents or isolated contexts. Pass the skill and realistic task, not your diagnosis or expected answer. Do not let evaluators discover previous outputs or temporary artifacts. Manually inspect results; automated scoring may support judgment but cannot replace it.

Read [references/persuasion-principles.md](references/persuasion-principles.md) only when designing pressure tests for discipline failures. See [examples/CLAUDE_MD_TESTING.md](examples/CLAUDE_MD_TESTING.md) for a full campaign example.
