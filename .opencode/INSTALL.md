# Installing Minipowers for OpenCode

## Prerequisites

- [OpenCode.ai](https://opencode.ai) installed

## Installation

Add minipowers to the `plugin` array in your `opencode.json` (global or project-level):

```json
{
  "plugin": ["minipowers@git+https://github.com/scottcwy/minipowers.git"]
}
```

Restart OpenCode. The plugin installs through OpenCode's plugin manager and
registers all skills.

Verify by asking: "Tell me about your minipowers"

OpenCode uses its own plugin install. If you also use Claude Code, Codex, or
another harness, install Minipowers separately for each one.

## Migrating from a manual checkout

Inspect old paths before changing them:

```bash
ls -ld ~/.config/opencode/plugins/minipowers.js ~/.config/opencode/skills/minipowers ~/.config/opencode/minipowers 2>/dev/null
```

Remove a path with `unlink` only when `ls -ld` identifies it as a symlink you created for Minipowers. Do not recursively delete directories from an installation guide. Archive or remove a previous clone manually only after checking its contents and Git remote.

Remove any obsolete Minipowers `skills.paths` entry from `opencode.json`, then follow the installation steps above.

## Usage

Use OpenCode's native `skill` tool:

```
use skill tool to list skills
use skill tool to load brainstorming
```

## Updating

OpenCode installs Minipowers through a git-backed package spec. Some OpenCode
and Bun versions pin that resolved git dependency in a lockfile or cache, so a
restart may not pick up the newest Minipowers commit. If updates do not appear,
clear OpenCode's package cache or reinstall the plugin.

To pin a specific version:

```json
{
  "plugin": ["minipowers@git+https://github.com/scottcwy/minipowers.git#main"]
}
```

## Troubleshooting

### Plugin not loading

1. Check logs: `opencode run --print-logs "hello" 2>&1 | grep -i minipowers`
2. Verify the plugin line in your `opencode.json`
3. Make sure you're running a recent version of OpenCode

### Windows install issues

Some Windows OpenCode builds have upstream installer issues with git-backed
plugin specs, including cache paths for `git+https` URLs and Bun not finding
`git.exe` even when it works in a normal terminal. If OpenCode cannot install
the plugin, try installing with system npm and pointing OpenCode at the local
package:

```powershell
npm install minipowers@git+https://github.com/scottcwy/minipowers.git --prefix "$HOME\.config\opencode"
```

Then use the installed package path in `opencode.json`:

```json
{
  "plugin": ["~/.config/opencode/node_modules/minipowers"]
}
```

### Skills not found

1. Use `skill` tool to list what's discovered
2. Check that the plugin is loading (see above)

### Tool mapping

Skills speak in actions ("create a todo", "dispatch a subagent", "read a file"). On OpenCode these resolve to:

- "Create a todo" / "mark complete in todo list" → `todowrite`
- `Subagent (general-purpose):` template → `task` tool with `subagent_type: "general"` (or `"explore"` for codebase exploration)
- "Invoke a skill" → OpenCode's native `skill` tool
- "Read a file" → `read`
- "Create a file" / "edit a file" / "delete a file" → `apply_patch`
- "Run a shell command" → `bash`
- "Search file contents" / "find files by name" → `grep`, `glob`
- "Fetch a URL" → `webfetch`

## Getting Help

- Report issues: https://github.com/scottcwy/minipowers/issues
- Full documentation: https://github.com/scottcwy/minipowers/blob/main/docs/README.opencode.md
