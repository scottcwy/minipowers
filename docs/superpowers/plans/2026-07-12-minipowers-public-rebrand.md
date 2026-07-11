# Minipowers Public Rebrand Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand the verified workflow V2 checkout as Minipowers, validate every supported distribution surface, and publish the result as `scottcwy/minipowers` on `main`.

**Architecture:** A deterministic branding contract separates active distribution files from immutable historical evidence. Runtime identifiers, plugin manifests, bootstrap loaders, skill namespaces, and public docs move together; legacy telemetry environment variables remain compatibility aliases. Publication uses a new remote so the upstream `obra/superpowers` remote and dirty source checkout remain untouched.

**Tech Stack:** Git, Node.js ESM tests, JSON plugin manifests, shell hooks, Markdown documentation, GitHub CLI.

## Global Constraints

- Public identity is `minipowers` / `Minipowers`; repository URL is `https://github.com/scottcwy/minipowers`.
- Cross-skill namespace is `minipowers:<skill-name>` and bootstrap skill is `using-minipowers`.
- Preserve Git history, `LICENSE`, upstream attribution, and immutable workflow evidence.
- Do not rewrite dated historical plans/specs, preserved transcripts, bundles, hashes, or result artifacts.
- Do not claim official marketplace availability.
- Keep legacy `SUPERPOWERS_*` telemetry opt-outs as accepted aliases while adding `MINIPOWERS_*` names.
- Push only after all local validations pass; target repository was verified empty.

---

### Task 1: Add the Active-Branding Contract

**Files:**
- Create: `tests/rebrand/test-minipowers-branding.mjs`
- Modify: none

**Interfaces:**
- Consumes: repository root, active manifest/runtime/document paths.
- Produces: a dependency-free executable test that rejects stale public identity and verifies required Minipowers identifiers.

- [ ] **Step 1: Write the failing branding test**

Create a Node test that reads the active files listed below and asserts their post-rebrand contract:

```js
#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const read = (path) => readFile(resolve(root, path), "utf8");

const codex = JSON.parse(await read(".codex-plugin/plugin.json"));
const claude = JSON.parse(await read(".claude-plugin/plugin.json"));
const kimi = JSON.parse(await read(".kimi-plugin/plugin.json"));
const pkg = JSON.parse(await read("package.json"));

for (const manifest of [codex, claude, kimi]) assert.equal(manifest.name, "minipowers");
assert.equal(pkg.name, "minipowers");
assert.equal(pkg.main, ".opencode/plugins/minipowers.js");

const required = {
  "README.md": ["# Minipowers", "scottcwy/minipowers", "Upstream attribution"],
  "hooks/session-start": ["skills/using-minipowers/SKILL.md", "minipowers:using-minipowers"],
  "hooks/session-start-codex": ["skills/using-minipowers/SKILL.md", "minipowers:using-minipowers"],
  "skills/using-minipowers/SKILL.md": ["name: using-minipowers"],
  ".opencode/plugins/minipowers.js": ["minipowers:", "using-minipowers"],
  ".pi/extensions/minipowers.ts": ["using-minipowers"],
};

for (const [path, needles] of Object.entries(required)) {
  const content = await read(path);
  for (const needle of needles) assert.ok(content.includes(needle), `${path}: ${needle}`);
}
```

Extend the test with an explicit active-file list that rejects `https://github.com/obra/superpowers`, `superpowers:`, and `using-superpowers`, except compatibility comments and upstream-attribution sections explicitly listed by path and marker.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node tests/rebrand/test-minipowers-branding.mjs`

Expected: FAIL because manifests and runtime files still identify as Superpowers and renamed paths do not exist.

- [ ] **Step 3: Commit the RED contract**

```bash
git add tests/rebrand/test-minipowers-branding.mjs
git commit -m "test: define minipowers branding contract"
```

---

### Task 2: Rename Runtime, Plugin, and Skill Identity

**Files:**
- Rename: `skills/using-superpowers/` → `skills/using-minipowers/`
- Rename: `.opencode/plugins/superpowers.js` → `.opencode/plugins/minipowers.js`
- Rename: `.pi/extensions/superpowers.ts` → `.pi/extensions/minipowers.ts`
- Rename: `assets/superpowers-small.svg` → `assets/minipowers-small.svg`
- Modify: `.codex-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, `.kimi-plugin/plugin.json`, `gemini-extension.json`, `package.json`
- Modify: `hooks/session-start`, `hooks/session-start-codex`, `GEMINI.md`, `.opencode/INSTALL.md`
- Modify: active `skills/**`, `scripts/**`, `tests/**`, and platform references that use the plugin namespace or bootstrap path.

**Interfaces:**
- Consumes: branding contract from Task 1 and existing platform bootstrap APIs.
- Produces: installable `minipowers` manifests, `minipowers:*` skill references, and a `using-minipowers` bootstrap across supported harnesses.

- [ ] **Step 1: Rename tracked runtime files and bootstrap directory**

Use `git mv` for the four paths above so history remains visible.

- [ ] **Step 2: Update manifest and runtime identifiers**

Set every active plugin/package name, repository/homepage URL, display name, runtime entry path, composer asset path, and marketplace development entry to Minipowers. Rename runtime constants and human-facing bootstrap text. Cross-skill invocations must use `minipowers:`; local relative skill paths remain relative.

For visual-companion telemetry, use this compatibility order:

```js
const TELEMETRY_DISABLE_ENV_VARS = [
  "MINIPOWERS_DISABLE_TELEMETRY",
  "SUPERPOWERS_DISABLE_TELEMETRY",
  "DISABLE_TELEMETRY",
  "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC",
];
```

Replace the upstream remote image and link with local Minipowers branding so the fork does not report usage to the upstream publisher.

- [ ] **Step 3: Update tests and sync tooling**

Update tests to assert Minipowers paths and namespaces. Rename test fixture destinations from `plugins/superpowers` to `plugins/minipowers`; keep strings that intentionally verify removal of obsolete legacy paths only when labeled as legacy assertions.

- [ ] **Step 4: Run focused runtime tests**

Run:

```bash
node tests/rebrand/test-minipowers-branding.mjs
bash tests/hooks/test-session-start.sh
bash tests/opencode/run-tests.sh
bash tests/kimi/run-tests.sh
bash tests/antigravity/run-tests.sh
node tests/pi/test-pi-extension.mjs
```

Expected: PASS for all commands.

- [ ] **Step 5: Commit runtime identity**

```bash
git add .codex-plugin .claude-plugin .cursor-plugin .kimi-plugin .opencode .pi assets gemini-extension.json package.json hooks scripts skills tests GEMINI.md
git commit -m "feat: rebrand runtime as minipowers"
```

---

### Task 3: Publish Minipowers Documentation and Attribution

**Files:**
- Replace: `README.md`
- Modify: `docs/README.kimi.md`, `docs/README.opencode.md`, `docs/testing.md`, `docs/porting-to-a-new-harness.md`, `CLAUDE.md`
- Create: `NOTICE.md`
- Test: `tests/rebrand/test-minipowers-branding.mjs`

**Interfaces:**
- Consumes: verified runtime names and actual platform installation layouts from Task 2.
- Produces: user-facing installation, use, update, troubleshooting, attribution, and validation documentation with no false marketplace claims.

- [ ] **Step 1: Write the Minipowers README**

Include these exact sections:

```markdown
# Minipowers
## What changed from upstream
## Installation
## How to use Minipowers
## Updating and uninstalling
## Troubleshooting
## Validation status
## Upstream attribution
## License
```

Installation commands must point only to `scottcwy/minipowers`. Explain automatic activation and explicit `$skill-name` invocation, and include a short example showing `writing-plans` choosing Compact for a bounded plan request and Detailed for high-risk/cross-interface work.

- [ ] **Step 2: Update active platform and contributor docs**

Replace public product/repository instructions in current docs. Preserve upstream references only inside the attribution section and `NOTICE.md`. Do not rewrite dated design/history documents.

- [ ] **Step 3: Run documentation and branding checks**

Run:

```bash
node tests/rebrand/test-minipowers-branding.mjs
rg -n --hidden -g '!\.git/**' -g '!docs/superpowers/plans/**' -g '!docs/superpowers/specs/**' -g '!docs/plans/**' -g '!tests/workflow-v2/evidence/**' -g '!tests/workflow-v2/results/**' 'obra/superpowers|superpowers:|using-superpowers' .
```

Expected: branding test PASS; search output contains only explicitly documented legacy compatibility or upstream-attribution lines.

- [ ] **Step 4: Commit documentation**

```bash
git add README.md NOTICE.md CLAUDE.md docs tests/rebrand
git commit -m "docs: publish minipowers usage guide"
```

---

### Task 4: Full Validation and GitHub Publication

**Files:**
- Modify: none unless a validation failure reveals a defect.
- Remote: add `minipowers` → `https://github.com/scottcwy/minipowers.git`.

**Interfaces:**
- Consumes: committed Minipowers repository and authenticated `scottcwy` GitHub session.
- Produces: remote `scottcwy/minipowers` default branch `main` matching the verified local HEAD.

- [ ] **Step 1: Run all structural and behavioral validation**

Run all 14 skill `quick_validate.py` checks, then:

```bash
node tests/rebrand/test-minipowers-branding.mjs
node tests/workflow-v2/test-materialize-scenario.mjs
node tests/workflow-v2/validate-routing-scenarios.mjs
node tests/workflow-v2/validate-writing-plans-mode.mjs
bash tests/shell-lint/test-lint-shell.sh
bash tests/codex-plugin-sync/test-sync-to-codex-plugin.sh
bash tests/hooks/test-session-start.sh
bash tests/opencode/run-tests.sh
bash tests/kimi/run-tests.sh
bash tests/antigravity/run-tests.sh
node tests/pi/test-pi-extension.mjs
git diff --check
git status --short --branch
```

Expected: all checks pass and the worktree is clean.

- [ ] **Step 2: Verify target state and add publication remote**

Run:

```bash
gh repo view scottcwy/minipowers --json isEmpty,defaultBranchRef,url
git remote add minipowers https://github.com/scottcwy/minipowers.git
```

Expected: target remains empty and the new remote is distinct from upstream `origin`.

- [ ] **Step 3: Push the verified commit as remote main**

Run: `git push -u minipowers HEAD:main`

Expected: a new `main` branch is created without force.

- [ ] **Step 4: Verify publication identity**

Run:

```bash
gh repo view scottcwy/minipowers --json defaultBranchRef,url
git rev-parse HEAD
git ls-remote minipowers refs/heads/main
```

Expected: GitHub default branch is `main` and its SHA exactly matches local HEAD.

- [ ] **Step 5: Set repository description**

Run:

```bash
gh repo edit scottcwy/minipowers --description "A concise, evidence-driven skill workflow for coding agents." --homepage "https://github.com/scottcwy/minipowers"
```

Expected: repository metadata displays the Minipowers name and concise description. Do not create a tag, release, or PR.
