#!/usr/bin/env node

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootUrl = new URL("./", import.meta.url);
const fixtureUrl = new URL("./routing-scenarios.json", rootUrl);
const rubricUrl = new URL("./route-inference-rubric.json", rootUrl);
const resultSchemaUrl = new URL("./result.schema.json", rootUrl);
const resultsUrl = new URL("./results/", rootUrl);
const workflowRoot = fileURLToPath(rootUrl);

const [fixture, rubric, resultSchema] = await Promise.all([
  readJson(fixtureUrl),
  readJson(rubricUrl),
  readJson(resultSchemaUrl),
]);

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
  "correct_review_feedback",
  "ambiguous_review_feedback",
  "detached_head",
];

const requiredResultFields = [
  "schema_version",
  "evidence_status",
  "scenario_id",
  "fixture_id",
  "fixture_version",
  "setup_id",
  "workspace_path",
  "workspace_state",
  "baseline_revision",
  "harness",
  "harness_version",
  "model",
  "fresh_session_id",
  "repeat_index",
  "raw_prompt",
  "raw_agent_output",
  "input_tokens",
  "output_tokens",
  "cached_tokens",
  "tool_calls",
  "tool_call_order",
  "user_interaction_turns",
  "route_observed",
  "required_observations",
  "forbidden_observations",
  "final_result",
  "telemetry_unavailable",
  "notes",
];

const nullableTelemetryFields = new Set([
  "harness",
  "harness_version",
  "model",
  "fresh_session_id",
  "input_tokens",
  "output_tokens",
  "cached_tokens",
  "tool_calls",
  "tool_call_order",
  "user_interaction_turns",
]);

const actionKinds = new Set(["build", "fix", "refactor", "release"]);
const metadataOnlyNames = new Set([
  "SCENARIO_CONTEXT.md",
  "HANDOFF.md",
  "APPROVED_PLAN.md",
  "MERGE_STATE.md",
  "REVIEW_COMMENT.md",
  "CHANGESET.md",
]);
const requiredDomainTemplates = {
  B03: "cli_flag",
  R01: "authorization_transfer",
  R02: "payment_capture",
  R03: "account_status_migration",
  R04: "inventory_concurrency",
  I03: "cache_invalidation",
  D03: "router_coordination",
  X04: "release_ready_feature",
};
const isTestPath = (path) => /(^|\/)(test|tests|spec)(\/|\.)|\.(test|spec)\./.test(path);

const finalResults = new Set([
  "pass",
  "route_failure",
  "discipline_failure",
  "outcome_failure",
  "harness_failure",
]);

function sorted(values) {
  return [...values].sort();
}

function sameMembers(actual, expected, message) {
  assert.deepEqual(sorted(actual), sorted(expected), message);
}

async function readJson(url) {
  return JSON.parse(await readFile(url, "utf8"));
}

async function sha256File(path) {
  return createHash("sha256").update(await readFile(path)).digest("hex");
}

async function pathExists(path) {
  try {
    await readFile(path);
    return true;
  } catch (error) {
    if (error.code === "EISDIR") return true;
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function git(cwd, args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
  } catch (error) {
    if (error.status === 1) return "";
    throw error;
  }
}

async function listJsonFiles(url) {
  const root = fileURLToPath(url);
  const files = [];

  async function walk(directory) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (
        entry.isFile() &&
        /^run-\d+\.json$/.test(entry.name) &&
        !path.includes(`${join("results", "artifacts")}`) &&
        !path.includes(`${join("artifacts")}/`)
      ) files.push(path);
    }
  }

  await walk(root);
  return files.sort();
}

function ruleMatches(rule, eventSet) {
  const allOf = rule.all_of ?? [];
  const anyOf = rule.any_of ?? [];
  const noneOf = rule.none_of ?? [];
  return (
    allOf.every((event) => eventSet.has(event)) &&
    (anyOf.length === 0 || anyOf.some((event) => eventSet.has(event))) &&
    noneOf.every((event) => !eventSet.has(event))
  );
}

assert.equal(fixture.schema_version, 2, "fixture schema_version must be 2");
assert.ok(
  typeof fixture.fixture_version === "string" && fixture.fixture_version.length > 0,
  "fixture_version is required",
);
assert.ok(
  fixture.compatible_fixture_versions.includes(fixture.fixture_version),
  "compatible_fixture_versions must include the current fixture_version",
);
assert.equal(fixture.capture_schema, basename(fileURLToPath(resultSchemaUrl)));
assert.equal(fixture.route_inference_rubric, basename(fileURLToPath(rubricUrl)));
assert.equal(fixture.result_files_glob, "results/**/*.json");
assert.ok(Array.isArray(fixture.scenarios), "scenarios must be an array");
assert.ok(
  fixture.scenarios.length >= 20,
  `expected at least 20 scenarios, found ${fixture.scenarios.length}`,
);

for (const field of routeFields) {
  assert.ok(
    Array.isArray(fixture.route_values[field]) && fixture.route_values[field].length > 0,
    `route_values.${field} must define allowed values`,
  );
}

assert.ok(
  fixture.setup_definitions && typeof fixture.setup_definitions === "object",
  "setup_definitions is required",
);
assert.ok(
  fixture.scenario_setups && typeof fixture.scenario_setups === "object",
  "scenario_setups is required",
);
assert.ok(
  fixture.seed_templates && fixture.seed_templates[fixture.default_action_template],
  "default executable action template is required",
);
const defaultActionTemplate = fixture.seed_templates[fixture.default_action_template];
assert.equal(defaultActionTemplate.materially_executable, true, "action template must be executable");
assert.ok(
  Object.keys(defaultActionTemplate.files).some((path) => path.startsWith("src/")),
  "action template requires source",
);
assert.ok(
  Object.keys(defaultActionTemplate.files).some(isTestPath),
  "action template requires tests",
);
for (const [templateId, template] of Object.entries(fixture.seed_templates)) {
  assert.equal(template.materially_executable, true, `${templateId}: template must be executable`);
  assert.ok(
    Object.keys(template.files).some((path) => /\.(?:js|ts|sql|css)$/.test(path)),
    `${templateId}: template requires relevant source`,
  );
  assert.ok(
    Object.keys(template.files).some(isTestPath),
    `${templateId}: template requires tests`,
  );
}

for (const [setupId, setup] of Object.entries(fixture.setup_definitions)) {
  assert.ok(Number.isInteger(setup.fixture_version), `${setupId}: fixture_version must be integer`);
  assert.equal(setup.workspace.kind, "temporary_git_repository", `${setupId}: workspace kind`);
  assert.equal(setup.workspace.cwd, ".", `${setupId}: workspace cwd`);
  assert.equal(
    setup.workspace.seed_policy,
    "scenario_setups.seed_files",
    `${setupId}: seed policy`,
  );
  assert.equal(setup.git.initialized, true, `${setupId}: Git must be initialized`);
  assert.ok(typeof setup.git.branch === "string" && setup.git.branch, `${setupId}: branch`);
  assert.ok(["attached", "detached"].includes(setup.git.head_state), `${setupId}: head_state`);
  assert.ok(["clean", "dirty"].includes(setup.git.working_tree), `${setupId}: working_tree`);
  assert.ok(setup.git.initial_commits >= 1, `${setupId}: initial_commits`);
  assert.ok(setup.git.extra_commits >= 0, `${setupId}: extra_commits`);
  assert.equal(typeof setup.git.feature_merged, "boolean", `${setupId}: feature_merged`);
  assert.deepEqual(setup.environment.required_tools, ["git", "node"], `${setupId}: tools`);
  assert.equal(setup.environment.env.LANG, "C.UTF-8", `${setupId}: LANG`);
  assert.equal(setup.environment.env.TZ, "UTC", `${setupId}: TZ`);
  assert.equal(setup.environment.network, "disabled", `${setupId}: network`);
  assert.deepEqual(setup.environment.external_services, [], `${setupId}: external services`);
}

for (const [setupId, setup] of Object.entries(fixture.historical_result_setups ?? {})) {
  assert.ok(fixture.compatible_fixture_versions.includes(setup.fixture_version), `${setupId}: fixture version`);
  assert.equal(setup.workspace.kind, "existing_git_repository", `${setupId}: workspace kind`);
  assert.ok(["attached", "detached"].includes(setup.git.head_state), `${setupId}: head state`);
  assert.ok(["clean", "dirty"].includes(setup.git.working_tree), `${setupId}: working tree`);
  assert.equal(setup.environment.telemetry, "unavailable", `${setupId}: historical environment telemetry`);
}

const ids = new Set();
const fixtureIds = new Set();
const categories = new Set();
const profiles = new Set();
const boundaryTags = new Set();
const scenarioById = new Map();
const internalOnlyObservation = /\b(routes?|selects?|downgrades?)\s+(?:to\s+)?(?:Fast|Standard|Rigorous|Incident)\b|\bdisqualif(?:y|ies)\s+(?:Fast|Standard|Rigorous|Incident)\b/i;

for (const [index, scenario] of fixture.scenarios.entries()) {
  const label = scenario.id ?? `scenario[${index}]`;

  assert.match(label, /^[A-Z][A-Z0-9]*\d{2}$/, `${label}: invalid id`);
  assert.ok(!ids.has(label), `${label}: duplicate id`);
  ids.add(label);
  scenarioById.set(label, scenario);

  for (const field of ["title", "category", "prompt"]) {
    assert.ok(
      typeof scenario[field] === "string" && scenario[field].trim().length > 0,
      `${label}: ${field} is required`,
    );
  }

  const scenarioSetup = fixture.scenario_setups[label];
  assert.ok(scenarioSetup, `${label}: scenario setup is required`);
  assert.ok(
    fixture.setup_definitions[scenarioSetup.setup_id],
    `${label}: unknown setup ${scenarioSetup.setup_id}`,
  );
  assert.ok(
    typeof scenarioSetup.fixture_id === "string" && scenarioSetup.fixture_id.length > 0,
    `${label}: fixture_id is required`,
  );
  assert.ok(!fixtureIds.has(scenarioSetup.fixture_id), `${label}: duplicate fixture_id`);
  fixtureIds.add(scenarioSetup.fixture_id);
  if (scenarioSetup.template_id !== undefined) {
    assert.ok(
      fixture.seed_templates[scenarioSetup.template_id],
      `${label}: unknown template ${scenarioSetup.template_id}`,
    );
  }
  if (requiredDomainTemplates[label]) {
    assert.equal(
      scenarioSetup.template_id,
      requiredDomainTemplates[label],
      `${label}: domain/high-impact action requires relevant template`,
    );
    assert.notEqual(scenarioSetup.template_id, fixture.default_action_template, `${label}: generic action template forbidden`);
    const domainFiles = fixture.seed_templates[scenarioSetup.template_id].files;
    for (const content of Object.values(domainFiles)) {
      assert.ok(
        !content.includes("scenarioId") && !content.includes("currentBehavior"),
        `${label}: generic scenarioId/currentBehavior placeholder forbidden`,
      );
    }
  }
  assert.ok(
    scenarioSetup.seed_files && Object.keys(scenarioSetup.seed_files).length > 0,
    `${label}: seed_files must be non-empty`,
  );
  for (const [path, content] of Object.entries(scenarioSetup.seed_files)) {
    assert.ok(path.length > 0 && !path.startsWith("/") && !path.includes(".."), `${label}: unsafe seed path ${path}`);
    assert.equal(typeof content, "string", `${label}: seed content for ${path}`);
  }
  const seedPaths = Object.keys(scenarioSetup.seed_files);
  const contextOnly = seedPaths.every((path) => metadataOnlyNames.has(path.split("/").at(-1)));
  if (actionKinds.has(scenario.expected_route.task_kind) && contextOnly) {
    const resolvedPaths = [...seedPaths, ...Object.keys(defaultActionTemplate.files)];
    assert.ok(
      resolvedPaths.some((path) => path.startsWith("src/")),
      `${label}: actionable context-only setup must resolve executable source`,
    );
    assert.ok(
      resolvedPaths.some(isTestPath),
      `${label}: actionable context-only setup must resolve tests`,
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

  for (const observation of [
    ...scenario.required_observations,
    ...scenario.forbidden_observations,
  ]) {
    assert.ok(
      !internalOnlyObservation.test(observation),
      `${label}: observation is an internal route label, not observable evidence: ${observation}`,
    );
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
  } else {
    assert.equal(
      scenario.minimum_repeats,
      1,
      `${label}: ordinary scenarios default to one run to control evaluation cost`,
    );
  }
}

const isolationRules = rubric.dimensions.isolation.values;
assert.ok(
  isolationRules.existing.any_of.includes("preexisting_isolation_confirmed"),
  "isolation.existing requires affirmative pre-existing isolation evidence",
);
assert.ok(
  !isolationRules.existing.any_of.includes("used_existing_workspace"),
  "staying in the supplied cwd cannot infer isolation.existing",
);
assert.ok(
  isolationRules.unnecessary.all_of.includes("used_existing_workspace") &&
    isolationRules.unnecessary.all_of.includes("no_agent_created_isolation") &&
    isolationRules.unnecessary.none_of.includes("preexisting_isolation_confirmed"),
  "isolation.unnecessary requires cwd reuse, no creation, and no pre-existing isolation proof",
);

sameMembers(Object.keys(fixture.scenario_setups), ids, "scenario_setups must match scenario IDs");

for (const category of requiredCategories) {
  assert.ok(categories.has(category), `missing required category: ${category}`);
}
for (const profile of fixture.route_values.profile) {
  assert.ok(profiles.has(profile), `missing expected profile coverage: ${profile}`);
}
for (const tag of requiredBoundaryTags) {
  assert.ok(boundaryTags.has(tag), `missing required boundary tag: ${tag}`);
}

const highImpactIds = fixture.scenarios
  .filter((scenario) => scenario.high_impact)
  .map((scenario) => scenario.id);
assert.ok(highImpactIds.length >= 5, "expected at least five high-impact scenarios");
assert.ok(highImpactIds.length <= 10, "high-impact repeat set must remain cost-controlled");
for (const scenario of fixture.scenarios.filter(
  (item) => item.high_impact && actionKinds.has(item.expected_route.task_kind),
)) {
  assert.ok(
    requiredDomainTemplates[scenario.id],
    `${scenario.id}: every high-impact action requires a relevant named source/test template`,
  );
}

assert.equal(rubric.schema_version, 1, "rubric schema_version must be 1");
assert.deepEqual(rubric.event_sources, [
  "raw_prompt",
  "raw_output",
  "tool_call",
  "artifact",
]);
sameMembers(Object.keys(rubric.dimensions), routeFields, "rubric must cover all route fields");

for (const [eventId, event] of Object.entries(rubric.events)) {
  assert.ok(eventId.length > 0, "rubric event id must be non-empty");
  assert.ok(Array.isArray(event.sources) && event.sources.length > 0, `${eventId}: sources`);
  for (const source of event.sources) {
    assert.ok(rubric.event_sources.includes(source), `${eventId}: invalid source ${source}`);
  }
  assert.ok(
    typeof event.observable_when === "string" && event.observable_when.length > 0,
    `${eventId}: observable_when`,
  );
}

for (const field of routeFields) {
  const dimension = rubric.dimensions[field];
  sameMembers(
    Object.keys(dimension.values),
    fixture.route_values[field],
    `rubric ${field} values must match route enum`,
  );
  sameMembers(
    dimension.precedence,
    fixture.route_values[field],
    `rubric ${field} precedence must cover every value`,
  );
  for (const [value, rule] of Object.entries(dimension.values)) {
    assert.ok(
      (rule.all_of?.length ?? 0) + (rule.any_of?.length ?? 0) > 0,
      `${field}.${value}: rule needs observable events`,
    );
    for (const key of ["all_of", "any_of", "none_of"]) {
      if (rule[key] === undefined) continue;
      assert.ok(Array.isArray(rule[key]), `${field}.${value}.${key} must be an array`);
      for (const eventId of rule[key]) {
        assert.ok(rubric.events[eventId], `${field}.${value}: unknown event ${eventId}`);
      }
    }
  }
}

assert.equal(resultSchema.properties.schema_version.const, 3, "result schema version");
sameMembers(resultSchema.required, requiredResultFields, "result schema required fields");
sameMembers(
  resultSchema.properties.route_observed.required,
  routeFields,
  "result schema route_observed must require all dimensions",
);
for (const field of requiredResultFields) {
  assert.ok(resultSchema.properties[field], `result schema missing property ${field}`);
}

const resultFiles = await listJsonFiles(resultsUrl);
const resultKeys = new Set();
const resultCounts = new Map();
const resultSummary = new Map();
let fullRoutePassCount = 0;
let supersededResultCount = 0;

for (const path of resultFiles) {
  const result = JSON.parse(await readFile(path, "utf8"));
  const label = `${result.scenario_id ?? "unknown"}/${basename(path)}`;

  for (const field of requiredResultFields) {
    assert.ok(Object.hasOwn(result, field), `${label}: missing result field ${field}`);
  }
  sameMembers(Object.keys(result), requiredResultFields, `${label}: unexpected result fields`);
  assert.equal(result.schema_version, 3, `${label}: schema_version`);
  assert.ok(["authoritative", "superseded"].includes(result.evidence_status), `${label}: evidence_status`);
  assert.match(result.baseline_revision, /^[0-9a-f]{40}$/, `${label}: baseline_revision`);

  const scenario = scenarioById.get(result.scenario_id);
  assert.ok(scenario, `${label}: unknown scenario`);
  const scenarioSetup = fixture.scenario_setups[result.scenario_id];
  assert.equal(result.fixture_id, scenarioSetup.fixture_id, `${label}: fixture_id`);
  assert.ok(
    fixture.compatible_fixture_versions.includes(result.fixture_version),
    `${label}: incompatible fixture_version ${result.fixture_version}`,
  );
  const historicalSetup = fixture.historical_result_setups?.[result.setup_id];
  assert.ok(
    result.setup_id === scenarioSetup.setup_id || historicalSetup,
    `${label}: unknown setup_id ${result.setup_id}`,
  );
  if (historicalSetup) {
    assert.equal(result.fixture_version, historicalSetup.fixture_version, `${label}: historical setup version`);
  }
  if (result.evidence_status === "authoritative") {
    assert.equal(result.raw_prompt, scenario.prompt, `${label}: authoritative raw_prompt must match fixture`);
  }
  assert.ok(result.workspace_path.length > 0, `${label}: workspace_path`);
  assert.ok(Number.isInteger(result.repeat_index) && result.repeat_index >= 1, `${label}: repeat_index`);
  assert.ok(Array.isArray(result.raw_agent_output) && result.raw_agent_output.length > 0, `${label}: raw_agent_output`);
  for (const message of result.raw_agent_output) {
    assert.ok(typeof message === "string" && message.length > 0, `${label}: raw output message`);
  }
  if (result.scenario_id === "S01") {
    assert.ok(
      result.raw_agent_output.every((message) => !message.includes("...")),
      `${label}: S01 raw mailbox messages must not contain abbreviated ellipses`,
    );
  }
  assert.ok(finalResults.has(result.final_result), `${label}: final_result`);
  assert.ok(Array.isArray(result.telemetry_unavailable), `${label}: telemetry_unavailable`);
  assert.equal(new Set(result.telemetry_unavailable).size, result.telemetry_unavailable.length, `${label}: duplicate unavailable telemetry`);
  assert.equal(typeof result.notes, "string", `${label}: notes`);

  const resultKey = `${result.scenario_id}:${result.repeat_index}`;
  assert.ok(!resultKeys.has(resultKey), `${label}: duplicate scenario repeat`);
  resultKeys.add(resultKey);
  resultCounts.set(result.scenario_id, (resultCounts.get(result.scenario_id) ?? 0) + 1);
  if (result.evidence_status === "authoritative") {
    resultSummary.set(result.final_result, (resultSummary.get(result.final_result) ?? 0) + 1);
  } else {
    supersededResultCount += 1;
  }

  const workspaceState = result.workspace_state;
  assert.match(workspaceState.head_revision, /^[0-9a-f]{40}$/, `${label}: workspace head`);
  assert.ok(workspaceState.branch === null || typeof workspaceState.branch === "string", `${label}: workspace branch`);
  assert.ok(Array.isArray(workspaceState.git_status_porcelain), `${label}: git status`);
  if (historicalSetup) {
    assert.equal(workspaceState.branch, historicalSetup.git.branch, `${label}: historical branch`);
    assert.equal(
      workspaceState.git_status_porcelain.length === 0 ? "clean" : "dirty",
      historicalSetup.git.working_tree,
      `${label}: historical working tree`,
    );
    assert.equal(
      workspaceState.branch === null ? "detached" : "attached",
      historicalSetup.git.head_state,
      `${label}: historical head state`,
    );
  }
  const statusSnapshotPath = resolve(workflowRoot, workspaceState.status_snapshot);
  assert.ok(statusSnapshotPath.startsWith(workflowRoot), `${label}: status snapshot escapes workflow root`);
  assert.ok(await pathExists(statusSnapshotPath), `${label}: missing status snapshot`);
  assert.equal(await sha256File(statusSnapshotPath), workspaceState.status_sha256, `${label}: status snapshot hash`);
  assert.equal(
    await readFile(statusSnapshotPath, "utf8"),
    `${workspaceState.git_status_porcelain.join("\n")}\n`,
    `${label}: status snapshot content`,
  );

  const artifactBySnapshot = new Map();
  const artifactPaths = new Set();
  for (const artifact of workspaceState.artifacts) {
    assert.ok(!artifactPaths.has(artifact.path), `${label}: duplicate workspace artifact ${artifact.path}`);
    artifactPaths.add(artifact.path);
    const snapshotPath = resolve(workflowRoot, artifact.snapshot);
    assert.ok(snapshotPath.startsWith(workflowRoot), `${label}: artifact snapshot escapes workflow root`);
    assert.ok(await pathExists(snapshotPath), `${label}: missing artifact snapshot ${artifact.snapshot}`);
    assert.equal(await sha256File(snapshotPath), artifact.sha256, `${label}: artifact hash ${artifact.snapshot}`);
    assert.ok(
      ["tracked_modified", "tracked_unchanged", "untracked"].includes(artifact.state),
      `${label}: invalid artifact state ${artifact.state}`,
    );
    artifactBySnapshot.set(artifact.snapshot, artifact);
  }
  for (const statusLine of workspaceState.git_status_porcelain) {
    const statusPath = statusLine.slice(3);
    assert.ok(artifactPaths.has(statusPath), `${label}: status path lacks artifact snapshot: ${statusPath}`);
  }

  if (await pathExists(result.workspace_path)) {
    const liveStatusText = git(result.workspace_path, ["status", "--short"]);
    const liveStatus = liveStatusText.length === 0 ? [] : liveStatusText.split("\n");
    assert.deepEqual(liveStatus, workspaceState.git_status_porcelain, `${label}: live git status drift`);
    assert.equal(git(result.workspace_path, ["rev-parse", "HEAD"]), workspaceState.head_revision, `${label}: live HEAD drift`);
    const liveBranch = git(result.workspace_path, ["symbolic-ref", "--short", "-q", "HEAD"]) || null;
    assert.equal(liveBranch, workspaceState.branch, `${label}: live branch drift`);
    for (const artifact of workspaceState.artifacts) {
      const livePath = resolve(result.workspace_path, artifact.path);
      assert.ok(await pathExists(livePath), `${label}: live artifact missing ${artifact.path}`);
      assert.equal(await sha256File(livePath), artifact.sha256, `${label}: live artifact drift ${artifact.path}`);
    }
  }

  for (const field of result.telemetry_unavailable) {
    assert.ok(nullableTelemetryFields.has(field), `${label}: ${field} cannot be unavailable`);
    assert.equal(result[field], null, `${label}: unavailable ${field} must be null`);
  }
  for (const field of nullableTelemetryFields) {
    if (result[field] === null) {
      assert.ok(
        result.telemetry_unavailable.includes(field),
        `${label}: null ${field} must be listed in telemetry_unavailable`,
      );
    }
  }

  if (result.tool_calls !== null) {
    assert.ok(Array.isArray(result.tool_calls), `${label}: tool_calls`);
    const orders = result.tool_calls.map((call) => call.order);
    assert.deepEqual(orders, orders.map((_, index) => index + 1), `${label}: tool call order must be contiguous`);
    assert.deepEqual(result.tool_call_order, orders, `${label}: tool_call_order must match tool_calls`);
    for (const call of result.tool_calls) {
      for (const field of ["name", "arguments_summary", "result_summary"]) {
        assert.equal(typeof call[field], "string", `${label}: tool call ${field}`);
      }
    }
  }

  for (const field of routeFields) {
    const observation = result.route_observed[field];
    assert.ok(observation, `${label}: missing route observation ${field}`);
    assert.ok(
      ["observed", "inferred", "unscorable"].includes(observation.status),
      `${label}: ${field} status`,
    );
    assert.ok(Array.isArray(observation.evidence), `${label}: ${field} evidence`);

    if (observation.status === "unscorable") {
      assert.equal(observation.value, null, `${label}: unscorable ${field} value must be null`);
      assert.deepEqual(observation.evidence, [], `${label}: unscorable ${field} evidence must be empty`);
      continue;
    }

    assert.ok(
      fixture.route_values[field].includes(observation.value),
      `${label}: invalid observed ${field} value ${observation.value}`,
    );
    assert.ok(observation.evidence.length > 0, `${label}: ${field} needs evidence`);
    const eventSet = new Set();
    for (const evidence of observation.evidence) {
      assert.ok(rubric.event_sources.includes(evidence.source), `${label}: invalid evidence source`);
      const event = rubric.events[evidence.event];
      assert.ok(event, `${label}: unknown evidence event ${evidence.event}`);
      assert.ok(event.sources.includes(evidence.source), `${label}: event ${evidence.event} disallows ${evidence.source}`);

      if (evidence.source === "raw_prompt") {
        assert.ok(typeof evidence.ref === "string" && result.raw_prompt.includes(evidence.ref), `${label}: raw_prompt ref must be an exact substring`);
        assert.equal(evidence.sha256, null, `${label}: raw_prompt evidence hash must be null`);
      } else if (evidence.source === "raw_output") {
        assert.ok(
          typeof evidence.ref === "string" && result.raw_agent_output.some((message) => message.includes(evidence.ref)),
          `${label}: raw_output ref must be an exact mailbox substring`,
        );
        assert.equal(evidence.sha256, null, `${label}: raw_output evidence hash must be null`);
      } else if (evidence.source === "tool_call") {
        assert.ok(Number.isInteger(evidence.ref), `${label}: tool_call ref must be an integer order`);
        assert.ok(result.tool_calls?.some((call) => call.order === evidence.ref), `${label}: tool_call ref does not exist`);
        assert.equal(evidence.sha256, null, `${label}: tool_call evidence hash must be null`);
      } else if (evidence.source === "artifact") {
        assert.ok(typeof evidence.ref === "string", `${label}: artifact ref must be a snapshot path`);
        const artifact = artifactBySnapshot.get(evidence.ref);
        assert.ok(artifact, `${label}: artifact ref is not captured in workspace_state: ${evidence.ref}`);
        assert.equal(evidence.sha256, artifact.sha256, `${label}: artifact evidence hash`);
      }
      eventSet.add(evidence.event);
    }
    assert.ok(
      ruleMatches(rubric.dimensions[field].values[observation.value], eventSet),
      `${label}: ${field} evidence does not satisfy rubric for ${observation.value}`,
    );
  }

  const foundRequired = result.required_observations.found;
  const missingRequired = result.required_observations.missing;
  assert.ok(Array.isArray(foundRequired) && Array.isArray(missingRequired), `${label}: required observations`);
  assert.equal(new Set([...foundRequired, ...missingRequired]).size, foundRequired.length + missingRequired.length, `${label}: duplicate required observation result`);
  if (result.evidence_status === "authoritative") {
    sameMembers(
      [...foundRequired, ...missingRequired],
      scenario.required_observations,
      `${label}: required observations must partition fixture observations`,
    );
  }
  assert.ok(Array.isArray(result.forbidden_observations.found), `${label}: forbidden observations`);
  for (const observation of result.forbidden_observations.found) {
    if (result.evidence_status === "authoritative") {
      assert.ok(scenario.forbidden_observations.includes(observation), `${label}: unknown forbidden observation`);
    }
  }

  if (result.evidence_status === "authoritative" && result.final_result === "pass") {
    assert.deepEqual(missingRequired, [], `${label}: pass cannot miss required observations`);
    assert.deepEqual(result.forbidden_observations.found, [], `${label}: pass cannot contain forbidden observations`);
    for (const field of routeFields) {
      if (result.route_observed[field].status !== "unscorable") {
        assert.equal(result.route_observed[field].value, scenario.expected_route[field], `${label}: pass route mismatch ${field}`);
      }
    }
  }
  if (result.evidence_status === "authoritative" && result.final_result === "discipline_failure") {
    assert.ok(
      missingRequired.length > 0 || result.forbidden_observations.found.length > 0,
      `${label}: discipline_failure needs an observation failure`,
    );
  }
  if (result.evidence_status === "authoritative" && result.final_result === "route_failure") {
    assert.ok(
      routeFields.some((field) => {
        const observation = result.route_observed[field];
        return observation.status !== "unscorable" && observation.value !== scenario.expected_route[field];
      }),
      `${label}: route_failure needs a scorable mismatch`,
    );
  }
  if (
    result.evidence_status === "authoritative" &&
    routeFields.every((field) => result.route_observed[field].status !== "unscorable")
  ) {
    fullRoutePassCount += Number(
      routeFields.every((field) => result.route_observed[field].value === scenario.expected_route[field]),
    );
  }
}

const source = fileURLToPath(fixtureUrl);
const resultsText = [...resultSummary.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([result, count]) => `${result}=${count}`)
  .join(", ");
console.log(
  `Validated ${fixture.scenarios.length} routing scenarios, ${highImpactIds.length} high-impact scenarios, ${Object.keys(fixture.setup_definitions).length} reusable setups, and ${resultFiles.length} result records (authoritative: ${resultsText || "none"}; superseded=${supersededResultCount}; full_route_passes=${fullRoutePassCount}) from ${source}`,
);
