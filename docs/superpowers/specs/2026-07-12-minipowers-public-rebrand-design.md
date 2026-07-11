# Minipowers Public Rebrand Design

**Date:** 2026-07-12
**Source branch:** `codex/superpowers-v2`
**Target repository:** `https://github.com/scottcwy/minipowers.git`

## Goal

Publish the verified workflow V2 branch as the public `minipowers` project. Public product identity, plugin/package identifiers, runtime namespace, installation commands, and active documentation must consistently use Minipowers while preserving upstream history, licensing, attribution, and immutable evaluation evidence.

## Identity contract

- Repository and product display name: `minipowers` / `Minipowers`.
- Plugin and package identifier: `minipowers`.
- Cross-skill namespace: `minipowers:<skill-name>`.
- Bootstrap skill: rename `using-superpowers` to `using-minipowers`, including its directory, frontmatter name, hooks, runtime loaders, references, and tests.
- Environment variables introduced by this fork use `MINIPOWERS_*`. Legacy `SUPERPOWERS_*` variables remain accepted only where removing them would break an existing installation or evaluation harness.

## Files in scope

Update active distribution surfaces:

- `.codex-plugin`, `.claude-plugin`, Kimi, OpenCode, Pi, Antigravity, Gemini, Cursor, Copilot, and shared hook/runtime manifests.
- Root package metadata, active scripts, active tests, current platform documentation, and README installation commands.
- Skill instructions and cross-skill references whose namespace must resolve after plugin installation.
- Asset filenames only when referenced as product-facing Minipowers assets; visual artwork may be retained if it does not falsely claim another publisher.

## Historical and upstream preservation

- Preserve the complete Git history and existing license.
- Add clear attribution that Minipowers is derived from `obra/superpowers` and document the fork's workflow changes.
- Do not mechanically rewrite dated plans, specs, preserved transcripts, bundles, hashes, or evidence artifacts. Historical `superpowers` text remains when it describes the original project or is required for reproducibility.
- Do not rewrite commits or force-push the source repository.

## README and usage

Replace the upstream-oriented README with a Minipowers guide that covers:

1. What Minipowers changes: evidence-driven Compact planning while preserving Detailed planning for larger or risky work.
2. Installation for Codex, Claude Code, OpenCode, Pi, Kimi, Antigravity, Gemini CLI, Cursor, and Copilot when supported by repository assets.
3. How automatic skill activation and explicit `$skill-name` use work.
4. Updating, uninstalling, troubleshooting, validation status, upstream attribution, and license.

Only publish commands verified against the actual repository layout. Do not claim official marketplace availability for the fork.

## Git and release strategy

- Keep the isolated worktree and original upstream remote intact.
- Add a separate `minipowers` remote pointing to `https://github.com/scottcwy/minipowers.git`.
- Commit the rebrand atomically after validation.
- Push the verified branch to `refs/heads/main` on the empty target repository and set its default branch to `main` if GitHub does not do so automatically.
- Do not create a PR for an empty target repository; the initial push is the publication event.
- Do not create a release or tag unless separately requested.

## Validation

- Search active distribution surfaces for stale `obra/superpowers`, plugin id `superpowers`, namespace `superpowers:`, and `using-superpowers`; allow only documented historical/evidence exceptions.
- Validate every skill structurally and validate Codex/Claude plugin manifests.
- Run workflow V2 validators and all local platform suites: shell lint, Codex sync, hooks, OpenCode, Kimi, Antigravity, and Pi.
- Verify installation commands and repository URLs in the new README.
- Run `git diff --check`, confirm a clean committed worktree, push, and verify the remote `main` SHA matches local HEAD.

## Failure handling

- If a platform requires a fixed upstream marketplace name or unsupported fork installation path, omit that command and explain the limitation.
- If a rename breaks runtime discovery, restore the last working identifier for that platform and document the compatibility alias rather than publishing an unverified instruction.
- Never overwrite a non-empty remote branch without inspecting it; the target is currently verified empty.
