# Minipowers Contributor Guidelines

Minipowers is a zero-runtime-dependency, cross-harness skills workflow. Preserve predictable behavior, evidence integrity, and compatibility across supported coding agents.

## Before changing behavior

- Read the relevant skill and its directly linked references completely.
- Use `minipowers:testing-skills` for behavior-shaping changes.
- Establish a realistic RED failure before adding instructions. If the control does not fail, do not add speculative rules.
- Preserve raw prompts, outputs, diffs, and unavailable telemetry honestly.
- Keep historical plans, specs, transcripts, bundles, and hashed evidence immutable.

## Scope

Core skills must be general-purpose. Project-, vendor-, domain-, or team-specific workflows belong in separate skills or plugins. Avoid unrelated refactors and new runtime dependencies.

## Cross-harness contract

A supported integration must:

1. Load `skills/using-minipowers/SKILL.md` at session start or clearly document a manual limitation.
2. Discover the shared `skills/` directory.
3. Map abstract actions to the harness's real tools without rewriting skill behavior.
4. Test bootstrap injection, skill discovery, and relevant lifecycle behavior.

Cross-skill references use the `minipowers:` namespace. Active public documentation points to `https://github.com/scottcwy/minipowers`.

## Pull requests

- One coherent problem per PR.
- Explain the observed failure and why the change belongs in Minipowers.
- Include exact validation commands and results.
- Identify residual uncertainty and uncaptured evidence.
- Show the complete diff to a human reviewer before publication.

## Required local checks

Run the affected platform tests plus:

```bash
node tests/rebrand/test-minipowers-branding.mjs
node tests/workflow-v2/validate-routing-scenarios.mjs
node tests/workflow-v2/validate-writing-plans-mode.mjs
bash tests/shell-lint/test-lint-shell.sh
git diff --check
```

Validate every changed skill with the skill-creator `quick_validate.py` script. Do not claim completion without fresh evidence.

## Attribution

Minipowers is derived from `obra/superpowers`. Preserve `LICENSE`, `NOTICE.md`, and upstream history. Fork-specific branding or workflow changes should not be submitted upstream as though they were upstream maintenance.
