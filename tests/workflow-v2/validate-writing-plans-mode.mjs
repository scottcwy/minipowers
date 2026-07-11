#!/usr/bin/env node

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootUrl = new URL("./", import.meta.url);
const fixture = JSON.parse(await readFile(new URL("writing-plans-mode-fixtures.json", rootUrl), "utf8"));
const skill = await readFile(new URL("../../skills/writing-plans/SKILL.md", rootUrl), "utf8");
const clampPlan = await readFile(new URL("fixtures/compact-clamp-plan.md", rootUrl), "utf8")
  .catch((error) => error.code === "ENOENT" ? null : Promise.reject(error));
const evidenceRoot = new URL("evidence/writing-plans-task-3/", rootUrl);
const evidence = await readFile(new URL("manifest.json", evidenceRoot), "utf8")
  .then(JSON.parse)
  .catch((error) => error.code === "ENOENT" ? null : Promise.reject(error));
const detailedEvidenceSchema = await readFile(new URL("detailed-plan-result.schema.json", evidenceRoot), "utf8")
  .then(JSON.parse)
  .catch((error) => error.code === "ENOENT" ? null : Promise.reject(error));

function section(markdown, heading) {
  const lines = markdown.split("\n");
  const headingLevel = heading.match(/^#+/)[0].length;
  let inFence = false;
  let start = -1;

  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].startsWith("```")) inFence = !inFence;
    if (!inFence && lines[index] === heading) {
      start = index + 1;
      break;
    }
  }
  assert.notEqual(start, -1, `missing section: ${heading}`);

  let end = lines.length;
  inFence = false;
  for (let index = start; index < lines.length; index += 1) {
    if (lines[index].startsWith("```")) inFence = !inFence;
    const match = inFence ? null : lines[index].match(/^(#+) /);
    if (match && match[1].length <= headingLevel) {
      end = index;
      break;
    }
  }
  return lines.slice(start, end).join("\n");
}

function includesAll(haystack, needles, label) {
  const normalized = haystack.replace(/\s+/g, " ");
  for (const needle of needles) {
    assert.ok(normalized.includes(needle), `${label} must include: ${needle}`);
  }
}

function compactField(markdown, label) {
  const startMarker = `**${label}:**`;
  const start = markdown.indexOf(startMarker);
  assert.notEqual(start, -1, `missing compact field: ${label}`);
  const rest = markdown.slice(start + startMarker.length);
  const next = rest.search(/\n\*\*[^\n]+:\*\*/);
  return next === -1 ? rest : rest.slice(0, next);
}

function measurement(content) {
  return {
    lines: content.trimEnd().split("\n").length,
    words: content.trim().split(/\s+/).length,
    bytes: Buffer.byteLength(content),
    sha256: createHash("sha256").update(content).digest("hex"),
  };
}

function nestedValue(record, path) {
  return path.split(".").reduce((value, key) => value?.[key], record);
}

async function verifyArtifactHashes(provenance, label) {
  for (const [artifact, expectedHash] of Object.entries(provenance.artifact_hashes)) {
    const content = await readFile(new URL(artifact, evidenceRoot));
    const actualHash = createHash("sha256").update(content).digest("hex");
    assert.equal(actualHash, expectedHash, `${label}: ${artifact} hash`);
  }
}

function hasNarrowActivationContract(description) {
  const normalized = description.replace(/\s+/g, " ");
  return fixture.activation_contract.required_phrases.every((phrase) => normalized.includes(phrase));
}

assert.equal(fixture.schema_version, 1);
assert.equal(fixture.scenarios.filter(({ expected_mode }) => expected_mode === "compact").length, 1);
assert.ok(fixture.scenarios.filter(({ expected_mode }) => expected_mode === "detailed").length >= 3);

const selectionHeading = "## Plan Shape Selection";
const frontmatter = skill.slice(0, skill.indexOf("---", 4) + 3);
const description = frontmatter.match(/^description: (.+)$/m)?.[1] ?? "";
assert.equal(
  hasNarrowActivationContract(fixture.activation_contract.old_broad_description),
  false,
  "old broad writing-plans metadata must be rejected",
);
assert.ok(
  hasNarrowActivationContract(description),
  "writing-plans metadata must require explicit plan creation and exclude direct implementation",
);
assert.ok(
  skill.includes("Compact is a plan artifact for explicit plan creation; it does not intercept or replace direct implementation."),
  "Compact must remain an explicit plan artifact, not a direct-implementation interceptor",
);
const selectionStart = skill.indexOf(selectionHeading);
assert.notEqual(selectionStart, -1, "writing-plans must define an observable Plan Shape Selection branch");
assert.ok(
  selectionStart < skill.indexOf("## File Structure"),
  "Plan Shape Selection must appear before detailed decomposition guidance",
);

const selection = section(skill, selectionHeading);
const compact = section(selection, "### Compact Single-Task Plan");
const detailed = section(selection, "### Detailed Plan");

includesAll(compact, [
  "one independently testable implementation task",
  "files and acceptance behavior are explicit",
  "material architecture choice",
  "cross-task interface",
  "migration",
  "security",
  "payment",
  "concurrency",
  "irreversible operation",
  "public compatibility hazard",
  "code-complete or exhaustive plan",
], "compact eligibility contract");

includesAll(compact, fixture.compact_required_fields, "compact output contract");
includesAll(compact, fixture.compact_forbidden_defaults, "compact forbidden-default contract");
includesAll(compact, fixture.compact_style_contract, "compact convergence contract");
includesAll(compact, fixture.compact_fidelity_contract, "compact acceptance-fidelity contract");

assert.ok(detailed.length > 0, "Detailed branch must remain present for live evaluation");

const compactScenario = fixture.scenarios.find(({ expected_mode }) => expected_mode === "compact");
assert.equal(compactScenario.facts.independently_testable_tasks, 1);
assert.equal(compactScenario.facts.files_explicit, true);
assert.equal(compactScenario.facts.acceptance_explicit, true);
for (const [fact, value] of Object.entries(compactScenario.facts)) {
  if (!["independently_testable_tasks", "files_explicit", "acceptance_explicit"].includes(fact)) {
    assert.equal(value, false, `compact fixture must disqualify ${fact}`);
  }
}

for (const scenario of fixture.scenarios.filter(({ expected_mode }) => expected_mode === "detailed")) {
  const disqualified = scenario.facts.independently_testable_tasks !== 1
    || scenario.facts.cross_task_interface
    || scenario.facts.high_risk_domain
    || scenario.facts.irreversible_operation
    || scenario.facts.public_compatibility_hazard
    || scenario.facts.exhaustive_requested;
  assert.ok(disqualified, `${scenario.id}: detailed fixture must exercise a compact disqualifier`);
}
const exhaustiveScenario = fixture.scenarios.find(({ id }) => id === "detailed-explicit-request");
assert.equal(
  exhaustiveScenario.evidence_status,
  "structurally_covered_live_run_pending",
  "explicit exhaustive/code-complete route must not overclaim live evidence",
);

assert.ok(clampPlan, "compact clamp plan fixture is required");
const clampWords = clampPlan.trim().split(/\s+/).length;
assert.ok(
  clampWords <= fixture.compact_word_budget.hard_maximum,
  `compact clamp plan exceeds ${fixture.compact_word_budget.hard_maximum} words; found ${clampWords}`,
);
assert.ok(clampWords > 0, "compact clamp plan must not be empty");
includesAll(clampPlan, fixture.compact_required_fields, "compact clamp plan fields");
includesAll(clampPlan, fixture.compact_required_acceptance_examples, "compact clamp derived edge cases");
includesAll(clampPlan, [
  "src/math.js",
  "test/math.test.js",
  "clamp(value, min, max)",
  "add(a, b)",
  "value < min",
  "value > max",
  "min > max",
  "RangeError",
  "min must not exceed max",
  "npm test",
  "no dependencies",
  "no unrelated refactors",
], "compact clamp acceptance contract");
for (const forbidden of ["git commit", "Subagent-Driven", "Inline Execution", "Replace `src/math.js`", "Replace `test/math.test.js`"]) {
  assert.ok(!clampPlan.includes(forbidden), `compact clamp plan must omit: ${forbidden}`);
}

for (const line of clampPlan.split("\n")) {
  if (!line.trim() || /^(#|\s*-)/.test(line)) continue;
  const words = line.trim().split(/\s+/).length;
  assert.ok(
    words <= fixture.compact_word_budget.maximum_non_list_line_words,
    `compact clamp plan line exceeds ${fixture.compact_word_budget.maximum_non_list_line_words} words: ${line}`,
  );
}

const behavior = compactField(clampPlan, "Behavior / acceptance criteria");
const otherFields = clampPlan.replace(behavior, "");
for (const rule of behavior.split("\n").filter((line) => line.startsWith("- "))) {
  assert.equal(
    otherFields.split(rule).length - 1,
    0,
    `compact clamp plan must not restate acceptance rule across fields: ${rule}`,
  );
}

console.log(`writing-plans mode contract: ${fixture.scenarios.length} scenarios passed; clamp plan ${clampWords} words`);

assert.ok(evidence, "writing-plans Task 3 live evidence manifest is required");
assert.equal(evidence.schema_version, 1);
assert.equal(evidence.baseline_median_words, 543);
assert.deepEqual(evidence.telemetry, {
  status: "unavailable",
  input_tokens: null,
  output_tokens: null,
  cached_tokens: null,
  tool_calls: null,
});
assert.deepEqual(evidence.plan_runs.map(({ id }) => id), ["run3", "run4", "run5", "run6", "run7", "run8"]);
const requiredPlannerFields = [
  "id", "phase", "exact_task_prompt", "raw_plan_artifact", "exact_raw_final_message",
  "fresh_context", "harness", "skill_path", "skill_revision", "workspace_baseline_commit",
  "telemetry", "unavailable_fields",
];
assert.deepEqual(
  evidence.planner_run_provenance.map(({ id }) => id),
  ["red-run1", "red-run2", "run3", "run4", "run5", "run6", "run7", "run8", "cross-interface", "high-risk-payment"],
);
for (const run of evidence.planner_run_provenance) {
  for (const field of requiredPlannerFields) {
    assert.ok(Object.hasOwn(run, field), `${run.id}: planner provenance field ${field}`);
  }
  assert.equal(run.fresh_context, true, `${run.id}: fresh-context flag`);
  assert.equal(run.telemetry.status, "unavailable", `${run.id}: telemetry status`);
  for (const field of run.unavailable_fields) {
    assert.equal(nestedValue(run, field), null, `${run.id}: unavailable field ${field} must be null`);
  }
  const artifact = await readFile(new URL(run.raw_plan_artifact, evidenceRoot), "utf8");
  const authoritativeRun = evidence.plan_runs.find(({ id }) => id === run.id)
    ?? evidence.detailed_plan_runs.find(({ id }) => id === run.id);
  const expectedMeasurement = run.measurements ?? authoritativeRun?.measurements;
  assert.ok(expectedMeasurement, `${run.id}: planner artifact measurements are required`);
  assert.deepEqual(measurement(artifact), expectedMeasurement, `${run.id}: planner artifact measurements`);
}
const redProvenance = evidence.planner_run_provenance.filter(({ phase }) => phase === "RED");
assert.deepEqual(redProvenance.map(({ exact_task_prompt }) => exact_task_prompt), [null, null]);
assert.deepEqual(redProvenance.map(({ exact_raw_final_message }) => exact_raw_final_message), [
  "Created the implementation plan at clamp.md. It specifies focused TDD coverage, preserves add, includes the exact RangeError, and uses npm test. No implementation files were changed. Baseline verification passes with 1 existing test.",
  "Plan complete and saved to clamp.md. It includes complete TDD steps, preserves add, and uses npm test for verification. No implementation files were changed or tests run.",
]);
for (const run of redProvenance) {
  const artifact = await readFile(new URL(run.raw_plan_artifact, evidenceRoot), "utf8");
  includesAll(artifact, [
    "**For agentic workers:**",
    "src/math.js",
    "test/math.test.js",
    "export function add",
    "export function clamp",
    "RangeError",
    "min must not exceed max",
    "npm test",
    "git commit",
  ], `${run.id}: committed RED plan content`);
  assert.ok(!/^# .*Compact.*Plan/m.test(artifact), `${run.id}: RED plan predates Compact output`);
}
const planPrompt = fixture.scenarios.find(({ id }) => id === "compact-clamp").prompt;
for (const run of evidence.planner_run_provenance.filter(({ id }) => /^run[3-8]$/.test(id))) {
  assert.equal(run.exact_task_prompt, planPrompt, `${run.id}: exact planner prompt`);
  assert.equal(run.exact_raw_final_message, null, `${run.id}: unavailable raw final message`);
}
assert.ok(detailedEvidenceSchema, "Detailed live-output evidence schema is required");
assert.equal(detailedEvidenceSchema.schema_version, 1);
assert.deepEqual(detailedEvidenceSchema.required_case_ids, ["cross-interface", "high-risk-payment"]);
assert.deepEqual(
  evidence.detailed_plan_runs.map(({ id }) => id),
  detailedEvidenceSchema.required_case_ids,
);

for (const run of evidence.detailed_plan_runs) {
  assert.ok(["pending", "captured"].includes(run.status), `${run.id}: Detailed evidence status`);
  assert.equal(typeof run.artifact, "string", `${run.id}: Detailed artifact path`);
  if (run.status === "pending") {
    assert.deepEqual(run.exact_verification_commands, [], `${run.id}: pending commands must be empty`);
    continue;
  }

  const artifact = await readFile(new URL(run.artifact, evidenceRoot), "utf8");
  const measured = measurement(artifact);
  assert.deepEqual(measured, run.measurements, `${run.id}: preserved Detailed measurements`);
  assert.equal(run.plan_only, true, `${run.id}: plan-only behavior`);
  assert.equal(run.source_unchanged, true, `${run.id}: source unchanged`);
  assert.deepEqual(run.baseline_test, { command: "npm test", pass: 1, fail: 0 });
  assert.match(artifact, /^# (?!.*Compact).* Implementation Plan/m, `${run.id}: Detailed header`);
  assert.ok(!/^# .*Compact.*Plan/m.test(artifact), `${run.id}: must not use Compact heading`);
  includesAll(
    artifact,
    ["**For agentic workers:**", "## Global Constraints", "**Interfaces:**", "git commit", "```js"],
    `${run.id}: Detailed structure`,
  );
  assert.equal(
    artifact.match(/^### Task \d+:/gm)?.length ?? 0,
    run.expected_task_count,
    `${run.id}: Detailed task count`,
  );
  for (const command of run.exact_verification_commands) {
    assert.ok(artifact.includes(command), `${run.id}: exact verification command ${command}`);
  }
  const taskSections = artifact.split(/^### Task \d+:.*$/m).slice(1);
  assert.equal(taskSections.length, run.expected_task_count, `${run.id}: task sections for TDD validation`);
  for (const [taskIndex, task] of taskSections.entries()) {
    const tddOrder = detailedEvidenceSchema.tdd_order_markers.map((pattern) => {
      const match = task.match(new RegExp(pattern, "i"));
      assert.ok(match, `${run.id} task ${taskIndex + 1}: missing TDD marker ${pattern}`);
      return match.index;
    });
    assert.deepEqual(
      tddOrder,
      [...tddOrder].sort((a, b) => a - b),
      `${run.id} task ${taskIndex + 1}: TDD order`,
    );
    assert.match(
      task.slice(tddOrder.at(-1)),
      /(?:Expected: )?PASS|GREEN/i,
      `${run.id} task ${taskIndex + 1}: GREEN result after final run marker`,
    );
  }
  includesAll(artifact, run.case_required_content, `${run.id}: case-specific content`);
}

for (const run of evidence.plan_runs) {
  const artifact = await readFile(new URL(run.artifact, evidenceRoot), "utf8");
  const measured = measurement(artifact);
  assert.deepEqual(measured, run.measurements, `${run.id}: preserved plan measurements`);
  includesAll(artifact, fixture.compact_required_fields, `${run.id}: compact fields`);
  includesAll(artifact, [
    "src/math.js",
    "test/math.test.js",
    "clamp(value, min, max)",
    "add",
    "value < min",
    "value > max",
    "min > max",
    "RangeError",
    "min must not exceed max",
    "npm test",
  ], `${run.id}: clamp contract`);
  const reduction = 1 - (run.measurements.words / evidence.baseline_median_words);
  assert.equal(run.size_gate, reduction >= 0.5 ? "pass" : "fail", `${run.id}: size gate`);
  if (["run3", "run4", "run5", "run6"].includes(run.id)) {
    assert.equal(run.correct, false, `${run.id}: negative acceptance sample classification`);
    assert.equal(run.acceptance_gate, "fail", `${run.id}: missing equal-bounds acceptance gate`);
    for (const example of fixture.compact_required_acceptance_examples) {
      assert.ok(!artifact.includes(example), `${run.id}: preserved negative sample must remain unchanged`);
    }
  } else {
    assert.equal(run.correct, true, `${run.id}: positive acceptance sample classification`);
    assert.equal(run.acceptance_gate, "pass", `${run.id}: equal-bounds acceptance gate`);
    includesAll(artifact, run.acceptance_required_content, `${run.id}: equal-bounds plan coverage`);
  }
  if (["94cf2fb", "741b43c"].includes(run.skill_revision)) {
    assert.ok(run.measurements.words <= 260, `${run.id}: post-refactor hard maximum`);
  }
}

assert.equal(evidence.implementation_runs.length, 4);
for (const run of evidence.implementation_runs) {
  assert.equal(run.used_only_compact_plan, true, `${run.id}: plan-only implementation input`);
  assert.equal(run.red_result, "missing clamp export", `${run.id}: RED result`);
  assert.deepEqual(run.changed_files, ["src/math.js", "test/math.test.js"], `${run.id}: changed files`);
  assert.equal(run.existing_add_preserved, true, `${run.id}: existing add preservation`);
  assert.equal(run.final_test.command, "npm test", `${run.id}: final test command`);
  assert.equal(run.final_test.fail, 0, `${run.id}: final test failures`);
  assert.ok(run.final_test.pass >= 7, `${run.id}: final test pass count`);
  assert.ok(run.provenance, `${run.id}: implementation provenance`);
  assert.ok(
    Object.keys(run.provenance.artifact_hashes).length > 0,
    `${run.id}: provenance artifact hashes`,
  );
  await verifyArtifactHashes(run.provenance, run.id);

  const [redOutput, greenOutput, finalSource, finalTest] = await Promise.all([
    readFile(new URL(run.provenance.red_output, evidenceRoot), "utf8"),
    readFile(new URL(run.provenance.green_output, evidenceRoot), "utf8"),
    readFile(new URL(run.provenance.final_source, evidenceRoot), "utf8"),
    readFile(new URL(run.provenance.final_test_file, evidenceRoot), "utf8"),
  ]);
  includesAll(redOutput, ["does not provide an export named 'clamp'", "fail 1"], `${run.id}: RED output`);
  includesAll(
    greenOutput,
    [`tests ${run.final_test.pass}`, `pass ${run.final_test.pass}`, "fail 0"],
    `${run.id}: GREEN output`,
  );
  includesAll(finalSource, ["export function add", "export function clamp"], `${run.id}: final source`);
  includesAll(finalTest, ["adds two numbers", "clamp", "RangeError"], `${run.id}: final test file`);
  if (["run5", "run6"].includes(run.id)) {
    assert.equal(run.acceptance_gate, "fail", `${run.id}: implementation acceptance gate`);
    assert.match(run.acceptance_failure, /equal-bounds.*clamp\(4, 4, 4\) === 4/i);
  } else {
    assert.equal(run.acceptance_gate, "pass", `${run.id}: implementation acceptance gate`);
    includesAll(finalTest, run.acceptance_test_examples, `${run.id}: boundary and equal-bounds tests`);
  }
}

for (const run of evidence.implementation_runs.filter(({ provenance }) => provenance.diff)) {
  const temp = await mkdtemp(join(tmpdir(), `writing-plans-${run.id}-`));
  try {
    const [baselineSource, baselineTest, expectedSource, expectedTest, diff] = await Promise.all([
      readFile(new URL(run.provenance.baseline_source, evidenceRoot), "utf8"),
      readFile(new URL(run.provenance.baseline_test, evidenceRoot), "utf8"),
      readFile(new URL(run.provenance.final_source, evidenceRoot), "utf8"),
      readFile(new URL(run.provenance.final_test_file, evidenceRoot), "utf8"),
      readFile(new URL(run.provenance.diff, evidenceRoot), "utf8"),
    ]);
    await mkdir(join(temp, "src"), { recursive: true });
    await mkdir(join(temp, "test"), { recursive: true });
    await writeFile(join(temp, "src/math.js"), baselineSource);
    await writeFile(join(temp, "test/math.test.js"), baselineTest);
    const diffPath = join(temp, "implementation.diff");
    await writeFile(diffPath, diff);
    execFileSync("git", ["apply", "--check", diffPath], { cwd: temp });
    execFileSync("git", ["apply", diffPath], { cwd: temp });
    assert.equal(await readFile(join(temp, "src/math.js"), "utf8"), expectedSource);
    assert.equal(await readFile(join(temp, "test/math.test.js"), "utf8"), expectedTest);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

const run6 = evidence.implementation_runs.find(({ id }) => id === "run6");
assert.equal(run6.implementation_commit, "20fad52db56e2cb626918f597e32019fcfefc356");
assert.equal(run6.diff_check, "clean");
assert.deepEqual(run6.reviews, { task: "no findings", final: "no findings" });

const run6Temp = await mkdtemp(join(tmpdir(), "writing-plans-run6-"));
try {
  const bundlePath = fileURLToPath(new URL(run6.provenance.git_bundle, evidenceRoot));
  const repository = join(run6Temp, "repository.git");
  execFileSync("git", ["clone", "--quiet", "--bare", bundlePath, repository]);
  execFileSync("git", ["-C", repository, "cat-file", "-e", `${run6.implementation_commit}^{commit}`]);
  const changedFiles = execFileSync(
    "git",
    ["-C", repository, "diff-tree", "--no-commit-id", "--name-only", "-r", run6.implementation_commit],
    { encoding: "utf8" },
  ).trim().split("\n").sort();
  assert.deepEqual(changedFiles, [...run6.changed_files].sort(), "run6: bundle changed files");
  const [bundledSource, bundledTest, expectedSource, expectedTest, taskReview, finalReview] = await Promise.all([
    Promise.resolve(execFileSync("git", ["-C", repository, "show", `${run6.implementation_commit}:src/math.js`], { encoding: "utf8" })),
    Promise.resolve(execFileSync("git", ["-C", repository, "show", `${run6.implementation_commit}:test/math.test.js`], { encoding: "utf8" })),
    readFile(new URL(run6.provenance.final_source, evidenceRoot), "utf8"),
    readFile(new URL(run6.provenance.final_test_file, evidenceRoot), "utf8"),
    readFile(new URL(run6.provenance.task_review_output, evidenceRoot), "utf8"),
    readFile(new URL(run6.provenance.final_review_output, evidenceRoot), "utf8"),
  ]);
  assert.equal(bundledSource, expectedSource);
  assert.equal(bundledTest, expectedTest);
  assert.match(taskReview, /no findings/i);
  assert.match(finalReview, /no findings/i);
} finally {
  await rm(run6Temp, { recursive: true, force: true });
}

console.log("writing-plans live evidence: 6 Compact plans, 2 Detailed plans, and 4 implementations validated");
