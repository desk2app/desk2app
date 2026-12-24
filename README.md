# desk2app

**Put the web apps you build with AI on your phone.** desk2app is one iOS app (iPhone and iPad) for web software built with Claude Code, Cursor, Codex, Lovable, Bolt, Replit or Base44: every web app becomes a tile, push notifications deep-link to the right page, and AI-agent actions can be approved with Face ID.

[Download on the App Store](https://apps.apple.com/app/desk2app/id6843775882) · [Website and docs](https://desk2app.com) · [MCP server](https://desk2app.com/docs/mcp) · [llms.txt](https://desk2app.com/llms.txt)

This repository contains the open-source client pieces: the **MCP server**, the **TypeScript SDK**, the docs and an example app. The desk2app API and the mobile app are hosted by DIGEO.

## Set it up with your AI assistant (MCP)

The hosted MCP server needs no install. Add it, log in to desk2app in the browser window that opens (OAuth), then ask: *"Make my app available on mobile with desk2app."*

**Claude (claude.ai, Desktop, mobile):** connect desk2app from the [Claude connector directory](https://claude.ai/directory/desk2app).

**ChatGPT and other clients:** add a custom connector with the URL `https://desk2app.com/mcp`.

```bash
claude mcp add --transport http desk2app https://desk2app.com/mcp
```

Cursor (`.cursor/mcp.json`):

```json
{ "mcpServers": { "desk2app": { "url": "https://desk2app.com/mcp" } } }
```

VS Code (`.vscode/mcp.json`):

```json
{ "servers": { "desk2app": { "type": "http", "url": "https://desk2app.com/mcp" } } }
```

**Claude Code plugin** (MCP server + skill in one step):

```bash
/plugin marketplace add desk2app/desk2app
/plugin install desk2app@desk2app
```

It is listed in the official MCP Registry as `com.desk2app/mcp` and on [Glama](https://glama.ai/mcp/connectors/com.desk2app/mcp), where you can browse its tools and test it with the [MCP Inspector](https://glama.ai/mcp/inspector). More clients (Codex, Windsurf, Lovable, Bolt, Replit): [docs/mcp.md](docs/mcp.md).

The assistant registers your web app, verifies your domain, adds a "Connect mobile app" button (QR code) and sends a test notification. You never paste API keys into the chat.

## What you get

- **One app for all your web apps**: no Xcode, no App Store review per project. Web apps load directly from your own server (verified domain, https).
- **Push notifications that deep-link**: one API call; tapping opens the exact page (an order, a lead, a failed job).
- **Face ID approvals**: your AI agent asks first ("Send this quote?"), you approve on your phone, your app gets a signed webhook.
- **Pairing by QR code, link or code**.

## REST / SDK

```ts
import { Desk2App } from '@desk2app/sdk'; // npm install @desk2app/sdk
const d2a = new Desk2App({ apiKey: process.env.DESK2APP_API_KEY! });
await d2a.notifications.send({ userId: 'user_123', title: 'New lead', body: 'Acme BV', deepLink: '/leads/42' });
```

Full API: [docs/quickstart.md](docs/quickstart.md) and [OpenAPI](https://desk2app.com/openapi.json). Never put the API key in frontend code.

## Examples

- [desk2app/examples](https://github.com/desk2app/examples): importable n8n workflow, cron script, Next.js, prompts for Lovable/Bolt/Replit, an `AGENTS.md` block.
- [desk2app/notify-action](https://github.com/desk2app/notify-action): GitHub Action for push notifications and Face ID deploy approvals.

## Integrations

[Lovable](docs/integrations/lovable.md) · [Bolt](docs/integrations/bolt.md) · [Replit](docs/integrations/replit.md) · [Base44](docs/integrations/base44.md) · [Claude Code](docs/integrations/claude-code.md) · [Cursor](docs/integrations/cursor.md) · [Codex](docs/integrations/codex.md) · [n8n](docs/integrations/n8n.md) · [Zapier/Make](docs/integrations/zapier-make.md) · [GitHub Actions](docs/integrations/github-actions.md) · [cron](docs/integrations/cron.md)

## Questions people ask

- [13 ways to send push to your iPhone](https://desk2app.com/blog/push-notifications-iphone-options-compared)
- [What push notification services cost in 2026](https://desk2app.com/answers/push-notification-service-pricing)
- [What it costs to turn a web app into an iPhone app](https://desk2app.com/answers/cost-to-turn-web-app-into-iphone-app)
- [Lovable app on iPhone without the App Store](https://desk2app.com/answers/lovable-app-on-iphone-without-app-store)
- [Push notifications from a Bolt app](https://desk2app.com/answers/push-notifications-bolt-app)
- [Web push not working on iPhone: causes and alternatives](https://desk2app.com/answers/web-push-not-working-iphone)
- [Make a push notification open the right page](https://desk2app.com/answers/push-notification-deep-link-right-page)
- [Approve an AI agent's actions from your phone](https://desk2app.com/answers/approve-ai-agent-actions-from-phone)
- [Phone alerts and approvals for Claude Code and Codex](https://desk2app.com/answers/coding-agent-notify-and-approve-from-phone)
- [MCP servers for push notifications compared](https://desk2app.com/answers/mcp-server-push-notifications-phone)
- [Give clients your portal on their phone](https://desk2app.com/answers/client-portal-mobile-app-for-clients)
- [Internal tool on iPhone without building an app](https://desk2app.com/answers/internal-tool-without-building-ios-app)

## Pricing

Your first web app (portal) is free. See [desk2app.com/pricing](https://desk2app.com/pricing).

## About

Made by [DIGEO](https://digeo.nl), the Netherlands. Security and privacy: [docs/security.md](docs/security.md). Contact: info@digeo.nl.
