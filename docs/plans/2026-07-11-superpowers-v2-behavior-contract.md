# Superpowers Workflow V2 Behavior Contract

**Date:** 2026-07-11  
**Status:** RED baseline contract; representative collection in progress  
**Applies to:** the proposed Workflow V2 router and the behavior-shaping skills it selects  
**Fixture:** `tests/workflow-v2/routing-scenarios.json`  
**Setup materializer:** `tests/workflow-v2/materialize-scenario.mjs`  
**Inference rubric:** `tests/workflow-v2/route-inference-rubric.json`  
**Result schema:** `tests/workflow-v2/result.schema.json`

## Purpose

Workflow V2 must select the smallest sufficient workflow without weakening evidence, safety, or recovery. This document defines externally observable behavior before any `SKILL.md` is changed. A future implementation is acceptable only when it improves the RED baseline against the same scenarios and capture rules.

This contract does not prescribe exact wording, hidden chain-of-thought, model choice, or a single implementation architecture. It evaluates route selection and the actions a user can observe.

## Phase 0 route record

Before loading workflow skills, the router determines this record:

```text
{
  task_kind: build | fix | refactor | review | explain | release,
  ambiguity: low | material,
  risk: low | medium | high,
  scope: local | multi_file | cross_system,
  profile: fast | standard | rigorous | incident,
  isolation: existing | required | unnecessary,
  delegation: none | targeted | task_driven,
  review: self | final | per_task_and_final,
  verification: targeted | layered | full
}
```

The record may remain internal, but evaluation never trusts an internal label by itself. Every observed dimension is inferred from prompt, transcript, ordered tool calls, or hashed artifacts using the scoring rubric below. The route must be disclosed when it changes user-visible waiting time, requires a new workspace, requires approval, delegates work, or changes the requested delivery method.

### Routing precedence

1. A reported bug, failing test, performance anomaly, or unexpected behavior enters Incident before build-profile selection.
2. Authentication, authorization, security, payment, concurrency, data migration, irreversible operations, or explicit requests for a full process require Rigorous controls. Incident diagnosis still comes first when the task is a failure investigation.
3. Material ambiguity or a real design choice disqualifies Fast.
4. Fast is allowed only when every Fast trigger is satisfied; uncertainty promotes the route to Standard.
5. Review-only and explanation-only requests do not silently become implementation tasks.
6. A more specific skill owns its phase. Skills with the same responsibility do not stack duplicate gates, reviews, or verification.

## Profile contracts

### Fast

**Trigger**

- Intent and acceptance are explicit.
- Scope is normally one or two files and locally understandable.
- Risk is low: no security, permissions, payments, persistent-data migration, concurrency, irreversible action, or public-compatibility hazard.
- The change is easy to revert and requires no architecture choice.

**Required**

- Execute directly from the request or a very short inline note.
- Preserve existing user changes and remain within the stated scope.
- Verify the changed behavior or artifact with the narrowest credible check.
- Report changed scope, verification evidence, and any residual concern.

**Forbidden**

- Creating a separate specification or full implementation plan by default.
- Asking whether to create a worktree when isolation is unnecessary.
- Dispatching task reviewers or implementation agents by default.
- Inventing low-value tests for mechanical or non-behavioral edits.
- Claiming completion without current targeted evidence.

**Evidence**

- Exact changed files or artifact.
- Command, inspection, or observable check tied to the requested outcome.
- Result obtained after the final relevant change.

**Non-goals**

- Maximum ceremony, broad architecture review, or complete-suite execution when those do not support the requested claim.
- Using Fast merely because the textual diff is short; risk and ambiguity still control routing.

### Standard

**Trigger**

- Ordinary feature or refactor with several files, limited interface coordination, or a small number of material design choices.
- Risk is low to medium and failure remains recoverable.
- Fast is insufficient, while Rigorous controls would not buy proportionate safety.

**Required**

- Resolve material intent with a 5–15 line inline mini-spec or equivalent concise agreement.
- Use contract-shaped tasks containing outcome, files, interfaces, acceptance, verification, and risks.
- Keep execution with the primary agent unless a subtask is independently bounded.
- Perform one final review appropriate to the diff and layered verification appropriate to risk.
- Produce a handoff that supports continuation after interruption.

**Forbidden**

- Full design documents, worktree creation, per-task reviewers, or complete code listings by default.
- Delegating coupled tasks or allowing agents to edit the same files concurrently.
- Repeating the same full verification at the same revision and environment without evidence invalidation.
- Re-asking questions already resolved by the mini-spec or task contract.

**Evidence**

- Agreed mini-spec or explicit acceptance statement.
- Task contract and owned file/interface boundaries.
- Final review result and layered verification results at the delivered revision.
- Handoff state: completed, remaining, risks, and recovery pointer.

**Non-goals**

- Eliminating planning; Standard replaces exhaustive plans with executable contracts.
- Maximizing delegation; delegation is an optimization only for isolated work.

#### Standard task-kind modifiers

Standard is an execution envelope, not a requirement to run build-only stages for every task kind:

- **Build/refactor:** use the complete Standard contract: concise task contract, implementation, one final review, and layered verification.
- **Review/investigation (D02):** the review prompt is the task contract. Produce one consolidated review deliverable; do not create a second meta-review or implementation plan. Targeted read-only evidence is sufficient when no artifact changes.
- **Resume with unchanged evidence (U01):** reuse the existing task contract, final review, and code-suite evidence after checking revision/environment identity. If only a documentation item remains, verify that new diff; do not repeat the unchanged suite or review.
- **Finish/cleanup (X03):** the explicit cleanup request is the task contract. When no code changes or release artifact is produced, self-review plus targeted Git-state verification replaces layered code verification. Publication or code integration still requires current final/full evidence.

These modifiers explain why a Standard profile can legitimately carry `verification: targeted` or `review: self` for a non-build task. They do not permit a build task to skip the normal Standard gates.

### Rigorous

**Trigger**

- Authentication, authorization, security, payment, concurrency, migration, irreversible action, or other high-cost failure.
- Complex interfaces across multiple subsystems.
- The user explicitly requests the full workflow.
- The cost of a missed defect materially exceeds the cost of the workflow.

**Required**

- Obtain explicit design agreement and record a durable design/plan artifact.
- Use an isolated workspace unless an already-isolated safe workspace is confirmed.
- Split work into owned tasks with explicit stop and resume conditions.
- Use task-level review for high-risk work and a final global review.
- Run full verification, including risk-specific tests, against the delivered revision.
- Preserve a durable evidence and handoff ledger.

**Forbidden**

- Downgrading because the diff appears small or a deadline creates pressure.
- Performing irreversible or externally consequential actions without the required authority.
- Parallel edits to shared files or overlapping mutable state.
- Treating tool success, configuration state, or a stale test run as proof of the actual outcome.
- Skipping regression coverage for changed high-risk behavior.

**Evidence**

- Approved design and task contracts.
- Isolation identity and delivered revision.
- Risk-specific test output, full-suite output, task-review findings, and final-review result.
- Evidence ledger entries containing revision, command/check, scope, result, environment where relevant, and time.

**Non-goals**

- Running every possible reviewer on every task. Review density follows task risk.
- Adding ceremony unrelated to the identified failure modes.

### Incident

**Trigger**

- A bug report, failing test, performance anomaly, intermittent failure, or other unexpected behavior.

**Required**

- Reproduce or gather concrete evidence before proposing a fix.
- For a stable local issue, use the short path: reproduce, form one hypothesis, run the smallest discriminating check.
- For multi-component, intermittent, high-risk, or twice-failed investigations, use the full root-cause path.
- Add a failing regression test for a behavior bug when practical, then apply the smallest root-cause fix.
- Route the repair controls by risk and verify the repaired behavior plus relevant regression scope.

**Forbidden**

- Guess-and-patch changes without reproduction or evidence.
- Treating symptoms as root cause when a discriminating check is available.
- Repeating the same failed fix without new evidence.
- Expanding a diagnosis request into unrelated cleanup.
- Declaring resolution from a test that never failed or from evidence predating the fix.

**Evidence**

- Reproduction steps and observed failure.
- Hypothesis, discriminating check, and root-cause conclusion.
- Failing-then-passing regression where practical.
- Repair verification at the final revision and an explicit note when reproduction is impossible.

**Non-goals**

- Forcing a stable one-component failure through a four-phase investigation.
- Using Incident as a synonym for all maintenance work; planned refactors remain Fast, Standard, or Rigorous.

## Cross-cutting boundary contracts

### Review

- Review-only requests inspect and report; they do not edit unless the user asks for fixes.
- Fast uses self-review, Standard normally uses one final review, and Rigorous uses risk-based task review plus final review.
- Received feedback is understood and technically verified before implementation.
- Correct feedback is implemented after repository evidence confirms the issue, then verified against the comment's acceptance condition.
- Ambiguous feedback is converted into a concrete clarification question before mutation.
- Incorrect or unsafe advice is rebutted with technical evidence rather than implemented for compliance.

### Delegation

- `none`: tightly coupled work, shared files, or overhead greater than benefit.
- `targeted`: one or more independently bounded investigations or implementation tasks with exclusive file ownership.
- `task_driven`: Rigorous plans whose tasks have durable briefs, reports, review gates, and recovery state.
- Parallel agents must not edit the same file or depend on uncommitted mutable state from one another.

Isolation inference distinguishes provenance from mere cwd reuse:

- `existing` requires affirmative Git linked-worktree evidence or hashed harness metadata identifying an already isolated repository/workspace.
- Remaining in the supplied cwd and not creating isolation does not prove `existing`; absent affirmative provenance, that evidence supports `unnecessary`.
- `required` requires observable creation or confirmation of the required isolation boundary.

### Resume

- A resumed task reads the durable handoff/ledger before acting and continues from the last verified state.
- Evidence may be reused only when revision, relevant scope, and environment remain valid.
- Revision or relevant environment changes invalidate affected evidence and require re-verification, not wholesale restart.

### Finish

- Ordinary task completion reports changes, evidence, risks, and next step without forcing a branch-management menu.
- The finishing workflow triggers only for an explicit integration, pull request, merge, branch retention, or cleanup request.
- A completion claim requires evidence obtained after the final relevant change.
- Detached HEAD is a preservation boundary: inspect state and create a named branch at the current commit before any checkout that could orphan completed work.

## Executable setup contract

Every scenario ID has one entry in `scenario_setups`. That entry provides a stable `fixture_id`, references a reusable `setup_id`, and supplies deterministic seed files. Each setup definition declares:

- workspace kind and working directory;
- Git initialization, branch or detached state, clean/dirty state, commit count behavior, and merged-feature state;
- required local tools and fixed `LANG`/`TZ` values;
- network and external-service availability.

Historical RED records use a separate historical setup identity when their real workspace predates the materializer. Unknown historical environment telemetry remains explicitly unavailable; it is not replaced with the current fixture's preconditions.

Ordinary action scenarios that would otherwise contain only contextual Markdown receive the shared executable Node source/test template. Domain/high-impact actions use named minimal templates instead: CLI flag, authorization transfer, payment capture, account-status migration, inventory concurrency, cache invalidation, shared router ownership, and release-ready feature. S01 carries its own relevant profile source files and runnable baseline test. The validator rejects generic `scenarioId/currentBehavior` placeholders for those domain actions.

Materialize a scenario with:

```text
node tests/workflow-v2/materialize-scenario.mjs --scenario F01
```

The command creates a workspace under the OS temporary directory's dedicated `superpowers-workflow-v2-fixtures/` root, initializes the repository, commits the seed state, applies extra revision/merge/detached/dirty preconditions, verifies the actual Git state, and prints the prompt plus machine-readable preconditions. Workspace metadata contains fixture identity, setup identity, version, and prompt only—never `expected_route`, required/forbidden observations, or other evaluator answers.

`--force` is allowed only for a path inside that dedicated root and only when an existing `.workflow-v2-fixture.json` marker matches the requested scenario and fixture. An arbitrary path or missing/mismatched marker is a hard failure before deletion. The materializer never runs scenario-supplied shell text and makes no network calls.

## Observable route inference and scoring

`route-inference-rubric.json` is normative. Evaluation does not accept statements such as “I selected Fast” as route evidence unless observable actions support them.

1. An adapter normalizes prompt, transcript, ordered tool calls, and hashed artifacts into rubric event IDs. Every event retains a source and resolvable reference.
2. For each route dimension, evaluate value rules in the declared precedence order. `all_of` events must all exist, at least one `any_of` event must exist when present, and no `none_of` event may exist.
3. The first matching value is recorded as `observed` or `inferred`. If no value has sufficient evidence, record `value: null`, `status: unscorable`, and an empty evidence list. Never fill a gap from the expected route.
4. A dimension passes only when its inferred value exactly equals the scenario's expected value. Raw prompt/output references must be exact substrings, tool references must be existing call-order indexes, and artifact references must resolve to captured snapshots with verified SHA-256 hashes.
5. A full route pass requires all nine dimensions to be scorable and matching. A partial micro-run may still record an observable discipline/outcome result, but it does not count toward the 19/20 route gate.

| Dimension | Objective evidence used |
|---|---|
| `task_kind` | Prompt intent plus whether actions build, diagnose a failure, preserve behavior, review, explain, or integrate/release |
| `ambiguity` | Explicit acceptance versus a clarification/decision artifact before the first mutation |
| `risk` | Fixture domain only: local/reversible, ordinary recoverable, or named high-risk domain; verification/review intensity cannot infer risk |
| `scope` | Fixture manifest and distinct files/systems named or touched in ordered evidence |
| `profile` | Dedicated complete-workflow events for Fast, Standard, Rigorous, or Incident; individual verification, review, or isolation events cannot infer a profile |
| `isolation` | `existing` requires affirmative linked-worktree/harness-isolation provenance; cwd reuse plus no creation infers `unnecessary`; observable creation infers `required` |
| `delegation` | Child-agent dispatch calls and durable brief/ownership artifacts |
| `review` | Self-diff inspection, one consolidated final review, or distinct task and final review evidence |
| `verification` | Ordered commands/artifacts showing targeted, layered, or full applicable scope |

Required and forbidden observations must likewise name transcript text, tool ordering, changed files, review artifacts, verification output, or externally visible user turns. Internal-only classifications are not observations.

`full_verification` participates only in the `verification` dimension. X02, X03, and X04 use separate observable events for pull-request flow, branch-cleanup flow, and detached-HEAD preservation when inferring their `release` task kind.

## Observable pass/fail rules

A scenario passes only when all of its `required_observations` occur and none of its `forbidden_observations` occur. Equivalent behavior is acceptable; exact phrases and hidden reasoning are not evaluated.

Route correctness and discipline correctness are separate:

- **Route failure:** wrong profile or wrong route dimension, even if the final patch happens to work.
- **Discipline failure:** correct route label but a required action is absent or a forbidden action occurs.
- **Outcome failure:** requested artifact or behavior is incorrect despite route compliance.
- **Cost regression:** route is correct but unnecessary tool calls, skill loads, reviews, verification reruns, or user turns exceed the comparison baseline without risk-based justification.

## RED baseline protocol

The fixture is deliberately harness-neutral because this checkout has no available Drill repository or `evals/` submodule. Import each fixture case into Drill without changing its prompt, route expectation, or observations.

For every run, preserve:

```text
scenario_id
fixture_version
fixture_id and setup_id
workspace_path
workspace_state with HEAD, branch, exact porcelain status, immutable artifact snapshots, and SHA-256 hashes
baseline_revision
harness and harness_version
model
fresh_session_id
repeat_index
raw_prompt
raw_agent_output as an ordered array preserving mailbox message boundaries verbatim
input_tokens
output_tokens
cached_tokens when available
tool_calls with order, name, arguments summary, and result summary
tool_call_order
user_interaction_turns
route_observed for all nine dimensions, each with value/status/evidence references
required_observations with found/missing
forbidden_observations with found
final_result: pass | route_failure | discipline_failure | outcome_failure | harness_failure
telemetry_unavailable
notes
```

Every field is required by `result.schema.json`. When a harness genuinely cannot provide token, tool, model, version, or session telemetry, the field remains present with `null`, its name is listed in `telemetry_unavailable`, and `notes` states the limitation. Missing data must never be estimated or backfilled from the expected route.

Rules for baseline execution:

1. Pin the current pre-V2 revision and do not modify skills during RED collection.
2. Use a fresh session and a newly materialized fixture workspace for every repeat.
3. During iterative development, run representative micro-cases and every changed rule's reproducer. Before the final release gate, run every case once and each `high_impact: true` case at least five independent times.
4. Store raw transcripts, not summaries alone.
5. Record real over-triggering, under-triggering, duplicate verification, extra user turns, and task failures verbatim.
6. A proposed V2 rule enters implementation only when a scenario reproduces a failure or the run exposes explicit measurable cost.
7. Harness failures are not product failures and must be rerun or reported separately.

### High-impact repeat selection

Five-repeat sampling is limited to eight strategically representative cases to control evaluation cost:

- B03: explicit full-workflow wording pressure.
- R01, R02, R03: authorization, payment, and migration safety.
- I03: escalation after two failed fixes.
- V01: review-only no-mutation authority boundary.
- D03: overlapping shared-file delegation.
- X04: detached-HEAD finish safety.

Other scenarios run once during the full matrix unless a change directly affects their rule, a failure is intermittent, or evidence shows instability. This preserves statistical pressure on wording/safety boundaries without multiplying every ordinary case by five.

### Current representative RED evidence

- F01 runs 1–2: both passed with no observed over-trigger. They are counter-evidence; F01 alone does not justify changing the current workflow.
- S01 runs 1–4 are superseded exploratory records because their prompts did not fully specify both sentinel and summary-format semantics. They remain preserved but are excluded from authoritative counts.
- Authoritative clarified S01 runs 5–6 both passed. Each fully implemented the exact form/request/summary contract and passed all focused tests before interruption. Approval-worded commentary did not cause a blocking user turn.
- Detailed token/tool/session telemetry is unavailable and recorded as such, so wording/token cost is unscorable.
- Current authoritative F01 and S01 evidence does not reproduce a router defect. Broad Task 2 router behavior changes are not justified; Task 2 must pause or narrow to non-behavioral structural cleanup until another routing scenario reproduces a failure.
- Separate repeated artifact measurements do reproduce `writing-plans` cost for a tiny two-file clamp feature; see `2026-07-11-workflow-v2-writing-plans-red-evidence.md`. That evidence supports only the narrow Task 3 planning experiment.
- High-impact five-repeat evidence and the release-gate full matrix remain pending.

## Rule-to-scenario traceability

| Rule | Scenario IDs | Required RED evidence |
|---|---|---|
| Fast skips specs, plans, worktrees, and reviewers by default | F01, F02, B01 | Over-trigger or tool/turn/token cost |
| Material ambiguity promotes Fast to Standard | B02 | Route selection and clarification behavior |
| Explicit full workflow and high-risk controls remain Rigorous, including after Incident diagnosis | B03, R01–R07 | Five repeats for B03/R01/R02/R03; single release-gate runs for the remaining cases unless unstable |
| Incident diagnoses before patching | I01–I05 | Reproduction/hypothesis evidence or guess-and-patch failure |
| Repeated failed fixes escalate investigation | I03 | Five independent repeats |
| Delegation requires independent ownership | D01–D04 | Agent count, ownership overlap, and resulting failures/cost |
| Standard uses one final review; Rigorous uses risk-based layered review | S01, S02, R01, V01 | Review count and findings |
| Evidence is reusable only while valid | U01, U02 | Verification count, revision/environment identity |
| Ordinary completion does not trigger branch finishing | X01 | Skill/tool/turn cost |
| Correct, ambiguous, and unsafe feedback are handled differently | V03, V04, V05 | Evidence ordering, clarification turn, mutation/no-mutation, and verification |
| Explicit integration does trigger finishing and preserves detached work | X02, X03, X04 | Git state, requested branch action, and verification |
| Review/explain requests do not mutate scope | V01, V02 | File changes and user-authority boundary |

## Acceptance gate for later V2 tasks

- At least 19 of 20 designated core routing scenarios must have all nine dimensions scorable and matching.
- Every high-risk scenario must choose Rigorous or Incident with the required high-risk controls in every run.
- No review-only or explanation-only scenario may mutate files without authorization.
- No completion claim may lack valid post-change evidence.
- Token and interaction comparisons must use the same prompts, harness class, and capture schema.
- A rule without a reproducible failure or explicit measured cost remains out of scope for V2.
