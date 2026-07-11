#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const rootUrl = new URL("./", import.meta.url);
const fixture = JSON.parse(await readFile(new URL("writing-plans-mode-fixtures.json", rootUrl), "utf8"));
const skill = await readFile(new URL("../../skills/writing-plans/SKILL.md", rootUrl), "utf8");
const clampPlan = await readFile(new URL("fixtures/compact-clamp-plan.md", rootUrl), "utf8")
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

assert.equal(fixture.schema_version, 1);
assert.equal(fixture.scenarios.filter(({ expected_mode }) => expected_mode === "compact").length, 1);
assert.ok(fixture.scenarios.filter(({ expected_mode }) => expected_mode === "detailed").length >= 3);

const selectionHeading = "## Plan Shape Selection";
assert.match(
  skill.slice(0, skill.indexOf("---", 4) + 3),
  /description: .*single.*multi-task.*before touching code/i,
  "writing-plans metadata must activate for both single-task and multi-task plans",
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

includesAll(detailed, [
  "multiple tasks",
  "cross-task interfaces",
  "material ambiguity",
  "high-risk work",
  "exhaustive or code-complete",
], "detailed selection contract");
includesAll(detailed, fixture.detailed_required_contract, "detailed preservation contract");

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

includesAll(skill, [
  "## Global Constraints",
  "**Interfaces:**",
  "Run: `pytest tests/path/test.py::test_name -v`",
  "Step 1: Write the failing test",
  "Step 5: Commit",
], "existing detailed template");

assert.ok(clampPlan, "compact clamp plan fixture is required");
const clampWords = clampPlan.trim().split(/\s+/).length;
assert.ok(
  clampWords <= fixture.compact_word_budget.hard_maximum,
  `compact clamp plan exceeds ${fixture.compact_word_budget.hard_maximum} words; found ${clampWords}`,
);
assert.ok(
  clampWords >= fixture.compact_word_budget.target_minimum
    && clampWords <= fixture.compact_word_budget.target_maximum,
  `compact clamp plan must target ${fixture.compact_word_budget.target_minimum}-${fixture.compact_word_budget.target_maximum} words; found ${clampWords}`,
);
includesAll(clampPlan, fixture.compact_required_fields, "compact clamp plan fields");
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
