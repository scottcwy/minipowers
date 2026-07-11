---
name: using-superpowers
description: Use when the user asks how installed skills should be selected, multiple skill descriptions clearly overlap for the same task, or a skill's platform activation mechanism is unclear. When the user explicitly requests another skill, activate that skill directly instead.
---

# Skill Selection

Activate the smallest sufficient set of skills.

1. Activate a skill the user explicitly requests.
2. Otherwise, activate a skill only when the task clearly matches its description. A remote possibility or shared keyword is not a match.
3. When skills overlap, prefer the most specific skill that covers the request. Add another only when it contributes a distinct, necessary workflow.
4. Follow instruction precedence from the host environment. A skill refines execution; it does not expand the user's request or override higher-priority instructions.

Activate this skill only for selection questions, genuine overlaps, or unclear platform activation. A request for another skill is not itself a trigger.
Once loaded for a task, do not activate or load it again during that task.

Do not announce routine activation unless the host requires it, the selected skill materially changes the plan, or it pauses for user input.

For ambiguous overlaps, parent/child skills, or platform tool mappings, read [references/selection-guide.md](references/selection-guide.md). Read only the relevant platform reference linked there.
