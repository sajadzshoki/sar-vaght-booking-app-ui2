# سر وقت (Sar Vaght) — agent guide

Mobile appointment-booking app UI. Persian, RTL, light + dark.

Before writing or changing anything, read:

1. [docs/rules.md](docs/rules.md) — scope, stack, structure, hard rules, quality gates
2. [docs/design-system.md](docs/design-system.md) — tokens, depth, rhythm, icons, motion, components
3. [progress.md](progress.md) — what is done and what is next; update it when you finish a step

The rules that are broken most often:

- No string literals in components (use `t()` or the data JSON).
- No colour, radius, shadow, size, spacing or duration outside the tokens; no arbitrary Tailwind values.
- Logical classes only (`ms- me- start- end-`), never left/right.
- Motion: transform and opacity only, through the utilities in `tokens.css`; no new looping animation,
  no second blurred layer on a screen.

Checks: `npx tsc --noEmit && npx eslint . && npm run build`

(In Claude Code, rename this file to `CLAUDE.md`.)
