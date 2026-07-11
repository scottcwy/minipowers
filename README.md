# Minipowers

Minipowers is a concise, evidence-driven skill workflow for coding agents. It combines brainstorming, implementation planning, TDD, systematic debugging, review, and branch-completion skills while choosing the smallest planning artifact that preserves acceptance quality.

The repository supports Codex, Claude Code, OpenCode, Kimi Code, Antigravity, Gemini CLI, Pi, Cursor-compatible hooks, and Copilot-compatible hooks through the manifests and adapters included here.

## What changed from upstream

Minipowers is derived from Superpowers and keeps its proven development skills. This fork adds an evidence-tested planning split:

- **Compact plans** for explicit, independently testable single-task plan requests with no material risk or cross-task interface. They are capped at 260 words and preserve every acceptance edge case.
- **Detailed plans** for multi-task, cross-interface, high-risk, migration, security, concurrency, irreversible, or explicitly exhaustive work. They retain interfaces, full TDD ordering, exact verification commands, and implementation detail.
- **Direct implementation stays direct.** Asking an agent to implement a simple task does not automatically divert it into a Compact planning-only response.

In the preserved evaluation, correct Compact plans were 218–237 words versus a 543-word baseline median, a 56–60% reduction. Implementations using only those plans passed their complete 7/7 and 8/8 test suites. Broad router and downstream workflow rewrites remain intentionally paused because the suspected failures were not reproducible.

## Installation

Clone URL used by all direct-install methods:

```text
https://github.com/scottcwy/minipowers.git
```

### Codex App and Codex CLI

Until this fork is listed in a Codex marketplace, install its skills from the repository:

```bash
git clone https://github.com/scottcwy/minipowers.git ~/.codex/minipowers
mkdir -p ~/.codex/skills
for skill in ~/.codex/minipowers/skills/*; do
  target="$HOME/.codex/skills/$(basename "$skill")"
  if [ -e "$target" ] || [ -L "$target" ]; then
    echo "Skipping existing skill: $target"
  else
    ln -s "$skill" "$target"
  fi
done
```

Start a new Codex task after installation. For the first task, explicitly request `$using-minipowers`; afterward Codex can select the installed skills from their descriptions. This manual Codex installation exposes the skills but does not install the repository's session-start hook.

### Claude Code

Inside Claude Code:

```text
/plugin marketplace add scottcwy/minipowers
/plugin install minipowers@minipowers-dev
```

Start a fresh session after installation.

### OpenCode

Add the Git-backed plugin to `opencode.json`:

```json
{
  "plugin": ["minipowers@git+https://github.com/scottcwy/minipowers.git"]
}
```

Restart OpenCode. See [docs/README.opencode.md](docs/README.opencode.md) for troubleshooting.

### Kimi Code

```text
/plugins install https://github.com/scottcwy/minipowers
```

Start a fresh session with `/new`. See [docs/README.kimi.md](docs/README.kimi.md).

### Antigravity

```bash
agy plugin install https://github.com/scottcwy/minipowers
```

### Gemini CLI

```bash
gemini extensions install https://github.com/scottcwy/minipowers
```

Update later with:

```bash
gemini extensions update minipowers
```

### Pi

```bash
pi install git:github.com/scottcwy/minipowers
```

For local development:

```bash
pi -e /path/to/minipowers
```

### Cursor and Copilot CLI

The repository includes Cursor and shared hook manifests, but this fork does not claim marketplace availability. Use a local/plugin-from-source installation supported by your current harness version, then start a fresh session and verify that `using-minipowers` is injected.

## How to use Minipowers

Once installed as a plugin, Minipowers injects `using-minipowers` at session start and the agent selects relevant skills automatically. You can also invoke a skill explicitly:

```text
Use $brainstorming to help me design a local-first notes app.
Use $writing-plans to create a plan for one bounded parser function. Plan only.
Use $systematic-debugging to diagnose this failing test before proposing a fix.
Use $test-driven-development while implementing this bug fix.
```

Plugin systems that display qualified names may show the same skills as `minipowers:brainstorming`, `minipowers:writing-plans`, and so on.

Typical flow:

1. `brainstorming` clarifies a new design before implementation.
2. `writing-plans` selects Compact or Detailed based on scope and risk.
3. `test-driven-development` establishes RED before implementation.
4. `systematic-debugging` handles unexpected failures with root-cause evidence.
5. `requesting-code-review` and `verification-before-completion` provide completion gates.
6. `finishing-a-development-branch` guides merge, PR, or cleanup decisions.

Minipowers works best on harnesses with subagent support. Without subagents, use the inline execution path documented by the skills.

## Updating and uninstalling

For Git-based installations:

```bash
git -C ~/.codex/minipowers pull --ff-only
```

Use the update command or plugin manager native to Claude Code, OpenCode, Kimi, Gemini, Antigravity, or Pi when installed through that harness.

To remove the manual Codex installation, delete the symlinks that point into `~/.codex/minipowers`, then remove that clone. Do not delete unrelated personal skills.

## Troubleshooting

- Start a new task/session after every install or update.
- Confirm `skills/using-minipowers/SKILL.md` exists in the installed package.
- Ask the agent: `Which Minipowers skills are available?`
- Explicitly invoke `$using-minipowers` if using the manual Codex skill installation.
- Run the platform-specific test or diagnostic described under `docs/` if bootstrap injection is missing.
- Report reproducible issues at <https://github.com/scottcwy/minipowers/issues>.

## Validation status

The current release candidate has passed structural validation for all skills, workflow V2 behavior checks, symlink-containment security tests, shell lint, Codex sync tests, session-start hooks, OpenCode, Kimi, Antigravity, Pi, and branding-contract tests. Publication is verified separately by matching the remote `main` SHA to the locally tested commit. Stored workflow evidence distinguishes authoritative partial route samples from unavailable full-route telemetry rather than inventing measurements.

## Upstream attribution

Minipowers is a derivative of [obra/superpowers](https://github.com/obra/superpowers), originally created by Jesse Vincent and contributors. The original MIT license and Git history are preserved. See [NOTICE.md](NOTICE.md) for fork details.

Minipowers is an independent fork. It is not an official Superpowers release and does not claim placement in upstream or vendor-operated marketplaces.

## License

MIT. See [LICENSE](LICENSE).
