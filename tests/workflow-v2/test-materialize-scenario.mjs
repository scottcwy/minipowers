#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const materializer = fileURLToPath(new URL("./materialize-scenario.mjs", import.meta.url));
const dedicatedRoot = resolve(tmpdir(), "superpowers-workflow-v2-fixtures");
const suffix = `${process.pid}-${Date.now()}`;
const normalWorkspace = join(dedicatedRoot, `materializer-test-${suffix}`);
const linkPath = join(dedicatedRoot, `materializer-link-${suffix}`);
const outsideRoot = join(tmpdir(), `workflow-v2-outside-${suffix}`);

function materialize(args) {
  return execFileSync(process.execPath, [materializer, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function rejectsEscape(args) {
  assert.throws(
    () => materialize(args),
    (error) => /escapes the dedicated fixture root/.test(error.stderr),
  );
}

await mkdir(dedicatedRoot, { recursive: true });
await mkdir(outsideRoot);

try {
  const created = JSON.parse(materialize(["--scenario", "F01", "--output", normalWorkspace]));
  assert.equal(await realpath(created.workspace), await realpath(normalWorkspace));

  const regenerated = JSON.parse(materialize([
    "--scenario", "F01",
    "--output", normalWorkspace,
    "--force",
  ]));
  assert.equal(await realpath(regenerated.workspace), await realpath(normalWorkspace));
  const marker = JSON.parse(await readFile(join(normalWorkspace, ".workflow-v2-fixture.json"), "utf8"));
  assert.equal(marker.scenario_id, "F01");

  await symlink(outsideRoot, linkPath);
  rejectsEscape(["--scenario", "F01", "--output", join(linkPath, "new")]);

  const outsideWorkspace = join(outsideRoot, "existing");
  await cp(normalWorkspace, outsideWorkspace, { recursive: true });
  rejectsEscape([
    "--scenario", "F01",
    "--output", join(linkPath, "existing"),
    "--force",
  ]);
} finally {
  await rm(normalWorkspace, { recursive: true, force: true });
  await rm(linkPath, { force: true });
  await rm(outsideRoot, { recursive: true, force: true });
}

console.log("materialize-scenario: normal creation/regeneration and symlink-parent rejection passed");
