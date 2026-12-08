---
title: desk2app for Cursor: mobile access and push notifications for the app you're building
description: Add the desk2app MCP server to Cursor via mcp.json. Cursor's agent then adds phone pairing, deep-link push notifications and Face ID approvals to your web app.
---
# desk2app for Cursor

Add this to `.cursor/mcp.json`:

```json
{ "mcpServers": { "desk2app": { "url": "https://desk2app.digeo.nl/mcp" } } }
```

Open Agent mode and ask: *"Make this app available on mobile with desk2app."*

To keep it consistent across sessions, add a project rule (`.cursor/rules/desk2app.mdc`):

```md
When adding notifications, use desk2app: POST https://desk2app.digeo.nl/v1/notifications from server code
with Authorization: Bearer $DESK2APP_API_KEY and a deepLink path. Never expose the key client-side.
Never put personal or confidential data in title/body; link to the page instead.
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
