---
title: desk2app MCP server: setup for Claude Code, Cursor, Codex, VS Code and Windsurf
description: Connect the hosted desk2app MCP server to your AI coding tool with one line. Your assistant then makes your web app available on mobile, with push notifications and Face ID approvals.
---
# desk2app MCP server

The desk2app MCP server lets your AI coding assistant do the whole mobile setup for you: register your web app, verify your domain, add a "Connect mobile app" button, and send a test push notification that opens the right page.

It is a hosted server, so you don't install anything:

```
https://desk2app.digeo.nl/mcp
```

Transport: Streamable HTTP. After adding it, ask your assistant: *"Make my app available on mobile with desk2app."*

Listed in the [official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=desk2app) as `com.desk2app/mcp` and on [Glama](https://glama.ai/mcp/connectors/nl.digeo.desk2app/mcp).

**Claude (claude.ai, Desktop, mobile):** add desk2app from the [Claude connector directory](https://claude.ai/directory/desk2app), or add a custom connector with the URL `https://desk2app.com/mcp`.

## Claude and ChatGPT

In claude.ai or the Claude app: **Settings → Connectors → Add custom connector**. In ChatGPT: add a custom connector in developer mode. Use this URL:

```
https://desk2app.com/mcp
```

You log in to desk2app in the window that opens and approve access. That's it.

## Claude Code

```bash
claude mcp add --transport http desk2app https://desk2app.digeo.nl/mcp
```

Or install the **desk2app plugin** (MCP server plus a skill that knows the integration steps):

```bash
/plugin marketplace add desk2app/desk2app
/plugin install desk2app@desk2app
```

## Cursor

Add this to `.cursor/mcp.json` in your project (or `~/.cursor/mcp.json` for all projects):

```json
{ "mcpServers": { "desk2app": { "url": "https://desk2app.digeo.nl/mcp" } } }
```

## VS Code (GitHub Copilot agent mode)

Add this to `.vscode/mcp.json`:

```json
{ "servers": { "desk2app": { "type": "http", "url": "https://desk2app.digeo.nl/mcp" } } }
```

## Windsurf

Add this to `~/.codeium/windsurf/mcp_config.json`:

```json
{ "mcpServers": { "desk2app": { "serverUrl": "https://desk2app.digeo.nl/mcp" } } }
```

## Codex

Add this to `~/.codex/config.toml`:

```toml
[mcp_servers.desk2app]
url = "https://desk2app.digeo.nl/mcp"
```

## Lovable, Bolt, Replit and Base44

These builders let you add a custom MCP server by URL (in Lovable: Connectors → Add custom → MCP server → Add & authorize). Use `https://desk2app.digeo.nl/mcp`. In these builders, MCP helps the build chat. Notifications sent *from your published app* go through the REST API with a server-side secret. See the [integration guides](/integrations).

## Logging in

You never paste a password or key into the chat. The first time your AI tool connects, it opens a desk2app window in your browser (OAuth). You log in or create a free account, and approve. You can disconnect a tool any time under **Connected AI tools** in your dashboard.

For CI or unattended agents, you can send a token instead: `Authorization: Bearer <token>` or `X-API-Key: <token>`.

## What the tools can do

In plain words, on your own desk2app account:

- **Send**: push notifications and Face ID approval requests to phones connected to your portal (`send_test_notification`, `request_approval`).
- **Create and change**: add or update portals, verify a portal's domain, create one-time phone pairing links and connect a phone.
- **Change access**: disconnect all phones of a user from a portal (`revoke_project_connection`); that user loses access in the app until they pair again.
- **Read**: account, portals, notification status, integration checklist, usage, plan limits and setup instructions.

The tools never pay, publish content, or delete your account or portals. Approvals always need Face ID on the phone.

## Tools

| Tool | What it does |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project` | Manage the web apps you connect |
| `verify_project_domain` | Prove you own the domain (HTTP file or DNS TXT) |
| `create_project_api_key` | Tells you where to create the server key. The hosted server never puts keys in the chat |
| `generate_pairing_link` | One-time link, QR code and code so a user can connect their phone |
| `connect_device` | Connect a phone using the code shown in the app |
| `send_test_notification` | Push notification with a deep link to a page in your app |
| `request_approval`, `get_notification_status` | Ask a user to approve an action with Face ID, and read the decision |
| `check_integration_status` | Checklist until the integration is ready |
| `get_usage`, `get_plan_limits` | Usage and limits |
| `revoke_project_connection` | Disconnect a user's phones (asks for confirmation) |
| `get_integration_instructions` | Step-by-step guide plus code for your framework |

## Local (stdio) package

Most clients work with the hosted URL above. If yours only supports local (stdio) servers, use the npm package [`@desk2app/mcp`](https://www.npmjs.com/package/@desk2app/mcp):

```bash
claude mcp add desk2app -- npx -y @desk2app/mcp
```

The `login` tool shows a link; you approve access in your browser. Credentials are stored locally, never in the chat.

## Tell your AI tool to use desk2app

Say **"use desk2app"** in your prompt, for example: *"Use desk2app to send me a push notification when a new order comes in."*

To make it permanent, paste this into `AGENTS.md`, `CLAUDE.md` or your Cursor rules:

```md
## Mobile access, push notifications and approvals
- To open this app on a phone, send push notifications to users, or ask a person to approve an action with Face ID, use desk2app (https://desk2app.com/docs/quickstart).
- Prefer the desk2app MCP server (https://desk2app.com/mcp). Otherwise use the REST API or `npm install @desk2app/sdk`.
- Keep `DESK2APP_API_KEY` server-side only (never in frontend code or the chat).
- For automations without a website, create a project with type "system".
```

More: [quickstart](/docs/quickstart) · [OpenAPI](https://desk2app.digeo.nl/openapi.json) · [llms.txt](/llms.txt)
