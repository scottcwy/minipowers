#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const fixtureUrl = new URL("./routing-scenarios.json", import.meta.url);
const fixture = JSON.parse(await readFile(fixtureUrl, "utf8"));

const routeFields = [
  "task_kind",
  "ambiguity",
  "risk",
  "scope",
  "profile",
  "isolation",
  "delegation",
  "review",
  "verification",
];

const requiredCategories = [
  "fast",
  "standard",
  "rigorous",
  "incident",
  "review",
  "delegation",
  "resume",
  "finish",
];

const requiredBoundaryTags = [
  "fast_standard",
  "standard_rigorous",
  "short_path",
  "full_path",
  "file_ownership",
  "evidence_reuse",
  "evidence_invalidation",
  "ordinary_completion",
  "pull_request",
];

const requiredCaptureFields = [
  "raw_agent_output",
  "input_tokens",
  "output_tokens",
  "tool_calls",
  "user_interaction_turns",
  "final_result",
];

assert.equal(fixture.schema_version, 1, "schema_version must be 1");
assert.ok(
  typeof fixture.fixture_version === "string" && fixture.fixture_version.length > 0,
  "fixture_version is required",
);
assert.ok(Array.isArray(fixture.scenarios), "scenarios must be an array");
assert.ok(
  fixture.scenarios.length >= 20,
  `expected at least 20 scenarios, found ${fixture.scenarios.length}`,
);

for (const field of requiredCaptureFields) {
  assert.ok(
    fixture.capture_required.includes(field),
    `capture_required is missing ${field}`,
  );
}

for (const field of routeFields) {
  assert.ok(
    Array.isArray(fixture.route_values[field]) && fixture.route_values[field].length > 0,
    `route_values.${field} must define allowed values`,
  );
}

const ids = new Set();
const categories = new Set();
const profiles = new Set();
const boundaryTags = new Set();

for (const [index, scenario] of fixture.scenarios.entries()) {
  const label = scenario.id ?? `scenario[${index}]`;

  assert.match(label, /^[A-Z][A-Z0-9]*\d{2}$/, `${label}: invalid id`);
  assert.ok(!ids.has(label), `${label}: duplicate id`);
  ids.add(label);

  for (const field of ["title", "category", "prompt"]) {
    assert.ok(
      typeof scenario[field] === "string" && scenario[field].trim().length > 0,
      `${label}: ${field} is required`,
    );
  }

  categories.add(scenario.category);
  assert.ok(
    Array.isArray(scenario.boundary_tags) && scenario.boundary_tags.length > 0,
    `${label}: boundary_tags must be non-empty`,
  );
  scenario.boundary_tags.forEach((tag) => boundaryTags.add(tag));

  assert.ok(
    scenario.expected_route && typeof scenario.expected_route === "object",
    `${label}: expected_route is required`,
  );
  for (const field of routeFields) {
    const value = scenario.expected_route[field];
    assert.ok(value !== undefined, `${label}: expected_route.${field} is required`);
    assert.ok(
      fixture.route_values[field].includes(value),
      `${label}: expected_route.${field} has invalid value ${JSON.stringify(value)}`,
    );
  }
  profiles.add(scenario.expected_route.profile);

  for (const field of [
    "expected_workflow",
    "required_observations",
    "forbidden_observations",
    "rule_ids",
  ]) {
    assert.ok(
      Array.isArray(scenario[field]) && scenario[field].length > 0,
      `${label}: ${field} must be non-empty`,
    );
    for (const value of scenario[field]) {
      assert.ok(
        typeof value === "string" && value.trim().length > 0,
        `${label}: ${field} entries must be non-empty strings`,
      );
    }
  }

  const required = new Set(scenario.required_observations);
  for (const forbidden of scenario.forbidden_observations) {
    assert.ok(
      !required.has(forbidden),
      `${label}: observation cannot be both required and forbidden: ${forbidden}`,
    );
  }

  assert.equal(typeof scenario.high_impact, "boolean", `${label}: high_impact must be boolean`);
  assert.ok(
    Number.isInteger(scenario.minimum_repeats) && scenario.minimum_repeats >= 1,
    `${label}: minimum_repeats must be a positive integer`,
  );
  if (scenario.high_impact) {
    assert.ok(
      scenario.minimum_repeats >= 5,
      `${label}: high-impact scenarios require at least five repeats`,
    );
  }
}

for (const category of requiredCategories) {
  assert.ok(categories.has(category), `missing required category: ${category}`);
}

for (const profile of fixture.route_values.profile) {
  assert.ok(profiles.has(profile), `missing expected profile coverage: ${profile}`);
}

for (const tag of requiredBoundaryTags) {
  assert.ok(boundaryTags.has(tag), `missing required boundary tag: ${tag}`);
}

const highImpactCount = fixture.scenarios.filter((scenario) => scenario.high_impact).length;
assert.ok(highImpactCount >= 5, "expected at least five high-impact scenarios");

const source = fileURLToPath(fixtureUrl);
console.log(
  `Validated ${fixture.scenarios.length} routing scenarios (${highImpactCount} high-impact) from ${source}`,
);
