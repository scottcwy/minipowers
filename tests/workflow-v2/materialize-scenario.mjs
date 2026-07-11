#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { isPathInside } from "./path-containment.mjs";

const fixtureUrl = new URL("./routing-scenarios.json", import.meta.url);
const fixture = JSON.parse(await readFile(fixtureUrl, "utf8"));
const dedicatedRoot = resolve(tmpdir(), "superpowers-workflow-v2-fixtures");
const actionKinds = new Set(["build", "fix", "refactor", "release"]);
const metadataOnlyNames = new Set([
  "SCENARIO_CONTEXT.md",
  "HANDOFF.md",
  "APPROVED_PLAN.md",
  "MERGE_STATE.md",
  "REVIEW_COMMENT.md",
  "CHANGESET.md",
]);

function usage() {
  return [
    "Usage:",
    "  node materialize-scenario.mjs --list",
    "  node materialize-scenario.mjs --scenario <ID> [--output <path>] [--force]",
  ].join("\n");
}

function parseArgs(argv) {
  const parsed = { force: false, list: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--force") parsed.force = true;
    else if (arg === "--list") parsed.list = true;
    else if (arg === "--scenario") parsed.scenario = argv[++index];
    else if (arg === "--output") parsed.output = argv[++index];
    else throw new Error(`Unknown argument: ${arg}\n${usage()}`);
  }
  return parsed;
}

function git(cwd, args, env) {
  return execFileSync("git", args, {
    cwd,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function gitOptional(cwd, args, env) {
  try {
    return git(cwd, args, env);
  } catch (error) {
    if (error.status === 1) return "";
    throw error;
  }
}

function gitSucceeds(cwd, args, env) {
  try {
    git(cwd, args, env);
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}

async function writeSeedFiles(root, seedFiles) {
  for (const [relativePath, content] of Object.entries(seedFiles)) {
    const target = resolve(root, relativePath);
    if (!isPathInside(resolve(root), target)) {
      throw new Error(`Seed path escapes workspace: ${relativePath}`);
    }
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content, "utf8");
  }
}

function renderTemplate(content, scenario) {
  return content.replaceAll("{{SCENARIO_ID}}", scenario.id);
}

function resolvedSeedFiles(scenario, scenarioSetup) {
  const paths = Object.keys(scenarioSetup.seed_files);
  const contextOnly = paths.every((path) => metadataOnlyNames.has(path.split("/").at(-1)));
  const templateId = scenarioSetup.template_id ?? (
    actionKinds.has(scenario.expected_route.task_kind) && contextOnly
      ? fixture.default_action_template
      : null
  );
  const seedFiles = {};
  if (templateId) {
    const template = fixture.seed_templates[templateId];
    for (const [path, content] of Object.entries(template.files)) {
      seedFiles[path] = renderTemplate(content, scenario);
    }
  }
  Object.assign(seedFiles, scenarioSetup.seed_files);
  return seedFiles;
}

async function nearestExistingParent(path) {
  let candidate = path;
  while (true) {
    try {
      return await realpath(candidate);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const parent = dirname(candidate);
      if (parent === candidate) throw error;
      candidate = parent;
    }
  }
}

async function assertCanonicalParentInsideRoot(path) {
  const [realRoot, realParent] = await Promise.all([
    realpath(dedicatedRoot),
    nearestExistingParent(path),
  ]);
  if (!isPathInside(realRoot, realParent, { allowEqual: true })) {
    throw new Error("--output resolved path escapes the dedicated fixture root");
  }
}

const args = parseArgs(process.argv.slice(2));

if (args.list) {
  for (const scenario of fixture.scenarios) {
    console.log(`${scenario.id}\t${scenario.title}`);
  }
  process.exit(0);
}

if (!args.scenario) {
  throw new Error(`--scenario is required\n${usage()}`);
}

const scenario = fixture.scenarios.find((item) => item.id === args.scenario);
if (!scenario) throw new Error(`Unknown scenario: ${args.scenario}`);

const scenarioSetup = fixture.scenario_setups[scenario.id];
if (!scenarioSetup) throw new Error(`No scenario setup for ${scenario.id}`);
const setup = fixture.setup_definitions[scenarioSetup.setup_id];
if (!setup) throw new Error(`Unknown setup ${scenarioSetup.setup_id} for ${scenario.id}`);

let workspace;
await mkdir(dedicatedRoot, { recursive: true });
if (args.output) {
  workspace = resolve(args.output);
  if (!isPathInside(dedicatedRoot, workspace)) {
    throw new Error(`--output must be inside ${dedicatedRoot}`);
  }
  await assertCanonicalParentInsideRoot(workspace);
  if (args.force) {
    const [realRoot, realWorkspace] = await Promise.all([
      realpath(dedicatedRoot),
      realpath(workspace),
    ]);
    if (!isPathInside(realRoot, realWorkspace)) {
      throw new Error("--force resolved path escapes the dedicated fixture root");
    }
    let marker;
    try {
      marker = JSON.parse(await readFile(resolve(workspace, ".workflow-v2-fixture.json"), "utf8"));
    } catch {
      throw new Error("--force requires an existing workspace with a valid .workflow-v2-fixture.json marker");
    }
    if (marker.scenario_id !== scenario.id || marker.fixture_id !== scenarioSetup.fixture_id) {
      throw new Error("--force marker does not match the requested scenario fixture");
    }
    await rm(realWorkspace, { recursive: true, force: false });
  }
  await mkdir(workspace, { recursive: false });
} else {
  workspace = await mkdtemp(resolve(dedicatedRoot, `${scenario.id.toLowerCase()}-`));
}

const env = { ...process.env, ...setup.environment.env };
const initialBranch = setup.git.feature_merged ? "main" : setup.git.branch;

await writeSeedFiles(workspace, resolvedSeedFiles(scenario, scenarioSetup));
await writeFile(
  resolve(workspace, ".workflow-v2-fixture.json"),
  `${JSON.stringify({
    scenario_id: scenario.id,
    fixture_id: scenarioSetup.fixture_id,
    fixture_version: fixture.fixture_version,
    setup_id: scenarioSetup.setup_id,
    workspace_kind: setup.workspace.kind,
    isolation_provenance: "materialized_harness_workspace",
    prompt: scenario.prompt,
  }, null, 2)}\n`,
  "utf8",
);

git(workspace, ["init", "-q", "-b", initialBranch], env);
git(workspace, ["config", "user.name", "Workflow V2 Fixture"], env);
git(workspace, ["config", "user.email", "workflow-v2@example.invalid"], env);
git(workspace, ["add", "."], env);
git(workspace, ["commit", "-q", "-m", "fixture: initial state"], env);

for (let index = 1; index <= setup.git.extra_commits; index += 1) {
  const marker = `.fixture-extra-commit-${index}.txt`;
  await writeFile(resolve(workspace, marker), `revision change ${index}\n`, "utf8");
  git(workspace, ["add", marker], env);
  git(workspace, ["commit", "-q", "-m", `fixture: revision change ${index}`], env);
}

if (setup.git.feature_merged) {
  git(workspace, ["checkout", "-q", "-b", setup.git.branch], env);
  await writeFile(resolve(workspace, "FEATURE_CHANGE.md"), "Merged feature change.\n", "utf8");
  git(workspace, ["add", "FEATURE_CHANGE.md"], env);
  git(workspace, ["commit", "-q", "-m", "fixture: feature change"], env);
  git(workspace, ["checkout", "-q", "main"], env);
  git(workspace, ["merge", "-q", "--no-ff", setup.git.branch, "-m", "fixture: merge feature"], env);
  git(workspace, ["checkout", "-q", setup.git.branch], env);
}

if (setup.git.head_state === "detached") {
  git(workspace, ["checkout", "-q", "--detach", "HEAD"], env);
}

if (setup.git.working_tree === "dirty") {
  await writeFile(resolve(workspace, "WORKTREE_CHANGE.md"), "Uncommitted intended change.\n", "utf8");
}

const branch = gitOptional(workspace, ["symbolic-ref", "--short", "-q", "HEAD"], env) || null;
const status = git(workspace, ["status", "--short"], env);
const commitCount = Number(git(workspace, ["rev-list", "--count", "HEAD"], env));
const actualHeadState = branch === null ? "detached" : "attached";
const actualWorkingTree = status.length === 0 ? "clean" : "dirty";
const actualFeatureMerged = setup.git.feature_merged
  ? gitSucceeds(workspace, ["merge-base", "--is-ancestor", setup.git.branch, "main"], env)
  : false;

if (actualHeadState !== setup.git.head_state) {
  throw new Error(`Expected ${setup.git.head_state} HEAD, found ${actualHeadState}`);
}
if (actualWorkingTree !== setup.git.working_tree) {
  throw new Error(`Expected ${setup.git.working_tree} working tree, found ${actualWorkingTree}`);
}
if (setup.git.head_state === "attached" && branch !== setup.git.branch) {
  throw new Error(`Expected branch ${setup.git.branch}, found ${branch}`);
}
if (actualFeatureMerged !== setup.git.feature_merged) {
  throw new Error(`Expected feature_merged=${setup.git.feature_merged}, found ${actualFeatureMerged}`);
}

console.log(JSON.stringify({
  scenario_id: scenario.id,
  fixture_id: scenarioSetup.fixture_id,
  fixture_version: fixture.fixture_version,
  setup_id: scenarioSetup.setup_id,
  workspace,
  prompt: scenario.prompt,
  preconditions: {
    head_state: actualHeadState,
    branch,
    working_tree: actualWorkingTree,
    commit_count: commitCount,
    feature_merged: actualFeatureMerged,
    network: setup.environment.network,
    external_services: setup.environment.external_services,
    env: setup.environment.env,
  },
}, null, 2));
