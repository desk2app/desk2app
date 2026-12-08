---
title: desk2app for OpenAI Codex: push notifications and mobile access via MCP
description: Connect OpenAI Codex to the hosted desk2app MCP server. Codex then makes your web app available in the desk2app iPhone app, with deep-link notifications and approvals.
---
# desk2app for Codex

Add this to `~/.codex/config.toml`:

```toml
[mcp_servers.desk2app]
url = "https://desk2app.digeo.nl/mcp"
```

Then ask Codex: *"Make this app available on mobile with desk2app."*

For repositories you share with a team, add a short section to `AGENTS.md`:

```md
## Notifications
Use desk2app for push notifications (POST /v1/notifications, server-side, key in DESK2APP_API_KEY).
Always include a deepLink to the relevant page. Ask for approval (POST /v1/approvals) before
irreversible actions taken by an agent.
```

## Sending notifications from the published app

MCP helps the build chat. Notifications sent *by your live app* go through one REST call from server-side code, with the key stored as a secret, never in the browser:

```ts
await fetch(`${process.env.DESK2APP_API_URL}/v1/notifications`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.DESK2APP_API_KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ userId: user.id, title: 'New order', body: 'Order #1042 is waiting for you.', deepLink: '/orders/1042' }),
});
```

`deepLink` is a path in your app. Tapping the notification opens exactly that page inside the desk2app app.

Next: [MCP setup](/docs/mcp) · [quickstart](/docs/quickstart)
