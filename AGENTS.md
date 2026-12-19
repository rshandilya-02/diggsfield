<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- TRIGGER.DEV SKILLS START -->
## Trigger.dev agent skills

This project has Trigger.dev agent skills installed in `.agents/skills/`. Before writing or changing Trigger.dev code (background tasks, scheduled tasks, realtime, or chat.agent AI agents), load the most relevant skill: `trigger-realtime-and-frontend`, `trigger-authoring-tasks`, `trigger-cost-savings`, `trigger-getting-started`.
<!-- TRIGGER.DEV SKILLS END -->

## Building blocks

For broad requests, inspect the existing code, choose the matching block below, and load its skill or MCP before designing a solution. Ask only when none fits.

- Framework: Next.js 16 App Router. Read the relevant `node_modules/next/dist/docs/` guide.
- Auth, organizations, billing: Clerk (`@clerk/nextjs`). Load the relevant Clerk skill.
- Deployment, Postgres, object storage, other services: Railway. Load `use-railway` and use the Railway MCP for platform operations.
- Durable workflows, background jobs, agent sessions: Trigger.dev (`@trigger.dev/sdk`, `src/trigger`). Load the relevant Trigger.dev skill.
- AI tooling and model providers: AI SDK (`ai`, Vercel AI Gateway). Load `ai-sdk` and its version-matched docs.
