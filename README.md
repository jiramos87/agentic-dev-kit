# agentic-dev-kit

A small, opinionated kit for building TypeScript / NestJS / Next.js apps with agents. It is the toolset I use to ship products from a PRD to a deployed app, captured so the workflow is reproducible (and so a portfolio can prove it).

MIT licensed. Originally authored.

## The loop

```
  ┌─────────┐    ┌─────┐    ┌───────┐    ┌───────────┐    ┌────────┐
  │ Explore │ -> │ PRD │ -> │ Grill │ -> │ Implement │ -> │ Verify │ -> ship -> learn
  └─────────┘    └─────┘    └───────┘    └─────┬─────┘    └────┬───┘
                              ^                │               │
                              └──── iterate ───┴──── iterate ──┘

  Claude Design  <->  UI   (runs on every visual change)
```

Define behavior first (PRD), grill it until the design and dependencies are locked, implement the smallest diff that satisfies it, verify with real gates, ship. Design changes flow through Claude Design and back into the codebase via `design-sync`. After each session, `learn` reflects on what worked and what fought back, feeding the lessons back into the repo context, memory, and skills so the next run starts better-equipped.

## What is in here

- `skills/` — Claude Code commands you drop into `.claude/commands/`:
  - `prd` — define a feature as a behavioral PRD via polling.
  - `prd-grill-me` — grill a draft PRD with relentless polling rounds until design, behavior, and dependencies are locked.
  - `implement` — implement a PRD with minimal diffs, grow tests from the acceptance.
  - `verify` — run lint, typecheck, tests, and build; report honestly.
  - `design-sync` — integrate a Claude Design handoff (tokens + components) into a Next.js + Tailwind + shadcn app.
  - `reconcile` — diff a shipped product against its PRD, log the deltas, and update the spec.
  - `learnings` — reflect on the session and feed the lessons back into repo context, memory, and skills.
- `templates/` — `prd-template.md`, `exploration-template.md`.
- `mcp-server/` — a small MCP server (stdio) with three tools:
  - `schema_introspect` — parse a Prisma schema into models + fields.
  - `scaffold_exhibit` — emit a portfolio exhibit (Project) record template as JSON.
  - `deploy_status` — probe one or more deploy URLs (HTTP status + latency).

## Use the skills

Copy the files in `skills/` into your project's `.claude/commands/` (rename without the `.md` if your client expects bare command names). Then invoke `/prd`, `/prd-grill-me`, `/implement`, `/verify`, `/design-sync`, `/reconcile`, `/learnings` in Claude Code.

## Use the MCP server

```bash
cd mcp-server
npm install
npm run build
```

Register it with your MCP host (stdio). Example Claude Code entry:

```json
{
  "mcpServers": {
    "agentic-dev-kit": { "command": "node", "args": ["/absolute/path/to/agentic-dev-kit/mcp-server/dist/index.js"] }
  }
}
```

During development you can run it without building: `npm run dev`.

## Status

Early. Built in public, dogfooded to build [jiramos87/portfolio](https://github.com/jiramos87/portfolio).
