# Skill Selection Guide

Read this guide only after the skill activates for overlapping descriptions or unclear platform mapping.

## Decision Rules

1. **Explicit request:** activate every skill the user asks to use, unless unavailable. State any unavailable skill briefly and continue with the closest safe alternative.
2. **Clear match:** compare the task with each candidate's description. Require a direct match to the task, artifact, tool, or failure mode.
3. **Specificity:** prefer the narrowest skill that fully covers the work. A specialized workflow normally beats a broad overview.
4. **Distinct contribution:** combine skills only when each owns a different required concern. Do not combine skills that prescribe competing ways to perform the same step.
5. **Sequence:** when both are necessary, apply a process skill before a domain or implementation skill. Load later-stage skills when that stage begins, not all at task start.

If the choice remains ambiguous, use the reversible option with the lowest context and operational cost. Ask the user only when the choice materially changes the result or authority required.

## Common Boundaries

| Situation | Selection |
|---|---|
| Simple fact, command, or file read | No skill unless one is explicitly requested or clearly required |
| Broad skill plus a specialized child | Use the child; add the parent only when it supplies required routing |
| Overlapping browser automation skills | For an owned local app needing repeatable screenshots, traces, or tests, prefer Playwright. For existing login state or a live browser session, prefer the matching session-control skill. Load only one. |
| Design plus framework-specific implementation | Use both only when design judgment and framework procedure are independently required |
| Implementation plus verification | Load verification guidance when verification begins |

## Communication

Do not narrate routine skill lookup. Mention a selected skill when its use explains a non-obvious action, changes the workflow, introduces meaningful cost, or requires the user to wait or decide.

## Platform Mapping

Skills describe actions rather than platform-specific tool names. Read only the reference for the active runtime:

- [Codex](codex-tools.md)
- [Claude Code](claude-code-tools.md)
- [Copilot CLI](copilot-tools.md)
- [Gemini CLI](gemini-tools.md)
- [Pi](pi-tools.md)
- [Antigravity](antigravity-tools.md)
