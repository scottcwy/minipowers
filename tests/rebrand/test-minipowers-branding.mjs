#!/usr/bin/env node

import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const read = (path) => readFile(resolve(root, path), "utf8");

async function exists(path) {
  try {
    await access(resolve(root, path));
    return true;
  } catch {
    return false;
  }
}

async function skillFiles() {
  const entries = await readdir(resolve(root, "skills"), { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => `skills/${entry.name}/SKILL.md`);
}

const manifests = [
  ".codex-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".kimi-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
];

for (const path of manifests) {
  const manifest = JSON.parse(await read(path));
  assert.equal(manifest.name, "minipowers", `${path}: plugin name`);
  if (manifest.homepage) assert.equal(manifest.homepage, "https://github.com/scottcwy/minipowers", `${path}: homepage`);
  if (manifest.repository) assert.equal(manifest.repository, "https://github.com/scottcwy/minipowers", `${path}: repository`);
}

const gemini = JSON.parse(await read("gemini-extension.json"));
assert.equal(gemini.name, "minipowers", "gemini extension name");

const claudeMarketplace = JSON.parse(await read(".claude-plugin/marketplace.json"));
assert.equal(claudeMarketplace.name, "minipowers-dev", "Claude development marketplace name");
assert.equal(claudeMarketplace.plugins[0].name, "minipowers", "Claude marketplace plugin name");

const pkg = JSON.parse(await read("package.json"));
assert.equal(pkg.name, "minipowers");
assert.equal(pkg.main, ".opencode/plugins/minipowers.js");
assert.deepEqual(pkg.pi.extensions, ["./.pi/extensions/minipowers.ts"]);

const codex = JSON.parse(await read(".codex-plugin/plugin.json"));
assert.equal(codex.interface.composerIcon, "./assets/minipowers-small.svg");

const required = {
  "README.md": [
    "# Minipowers",
    "https://github.com/scottcwy/minipowers",
    "## How to use Minipowers",
    "## Upstream attribution",
  ],
  "NOTICE.md": ["obra/superpowers", "Minipowers"],
  "hooks/session-start": ["skills/using-minipowers/SKILL.md", "minipowers:using-minipowers"],
  "hooks/session-start-codex": ["skills/using-minipowers/SKILL.md", "minipowers:using-minipowers"],
  "skills/using-minipowers/SKILL.md": ["name: using-minipowers"],
  ".opencode/plugins/minipowers.js": ["minipowers:", "using-minipowers"],
  ".pi/extensions/minipowers.ts": ["using-minipowers", "Minipowers"],
  "skills/brainstorming/scripts/server.cjs": [
    "MINIPOWERS_DISABLE_TELEMETRY",
    "SUPERPOWERS_DISABLE_TELEMETRY",
    "https://github.com/scottcwy/minipowers",
  ],
};

for (const [path, needles] of Object.entries(required)) {
  const content = await read(path);
  for (const needle of needles) assert.ok(content.includes(needle), `${path}: missing ${needle}`);
}

for (const path of [
  "skills/using-superpowers",
  ".opencode/plugins/superpowers.js",
  ".pi/extensions/superpowers.ts",
  "assets/superpowers-small.svg",
]) {
  assert.equal(await exists(path), false, `${path}: legacy runtime path must be absent`);
}
assert.equal(await exists("assets/minipowers-small.svg"), true, "Minipowers composer asset must exist");

const readme = await read("README.md");
const preAttributionReadme = readme.split("## Upstream attribution")[0];
assert.doesNotMatch(preAttributionReadme, /https:\/\/github\.com\/obra\/superpowers(?:\.git)?/i, "README public instructions must not use upstream URL");
assert.doesNotMatch(preAttributionReadme, /superpowers:/i, "README public instructions must not use upstream namespace");
assert.doesNotMatch(preAttributionReadme, /using-superpowers/i, "README public instructions must not use upstream bootstrap name");

const activeIdentityFiles = [
  ...(await skillFiles()),
  ...manifests,
  ".claude-plugin/marketplace.json",
  "gemini-extension.json",
  "package.json",
  "hooks/session-start",
  "hooks/session-start-codex",
  "GEMINI.md",
  ".opencode/INSTALL.md",
  ".opencode/plugins/minipowers.js",
  ".pi/extensions/minipowers.ts",
  "docs/README.kimi.md",
  "docs/README.opencode.md",
  "docs/testing.md",
  "docs/porting-to-a-new-harness.md",
  "CLAUDE.md",
];

for (const path of activeIdentityFiles) {
  const content = await read(path);
  assert.doesNotMatch(content, /superpowers:/i, `${path}: stale skill namespace`);
  assert.doesNotMatch(content, /using-superpowers/i, `${path}: stale bootstrap name`);
  assert.doesNotMatch(content, /https:\/\/github\.com\/obra\/superpowers(?:\.git)?/i, `${path}: stale public repository URL`);
}

console.log(`minipowers branding contract passed across ${activeIdentityFiles.length} active files`);
