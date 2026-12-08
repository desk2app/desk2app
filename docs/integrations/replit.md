---
title: Mobile app and push notifications for Replit web apps (desk2app)
description: Open your Replit web app on your iPhone in the desk2app app, with deep-link push notifications and Face ID approvals. Connect Replit Agent to the desk2app MCP server over HTTPS.
---
# desk2app for Replit apps

Replit Agent can build native mobile apps with Expo, but an existing Replit **web** app isn't converted with one click: you rebuild it as an Expo project. At the time of writing, Replit's docs also say publishing to Google Play is not yet supported ([Replit docs](https://docs.replit.com/replitai/building-mobile-apps)).

With desk2app, your existing web app runs inside one iPhone app, with push notifications that open the right page.

## Connect Replit Agent

In the *Integrations* pane, under *MCP Servers for Replit Agent*, add a custom server:

- **URL:** `https://desk2app.digeo.nl/mcp`
- **Header (optional):** `X-API-Key: <account token>`. Without it, the agent shows you a login link to approve.

Replit routes custom MCP traffic through its security scanner ([Replit docs](https://docs.replit.com/build/connect-via-mcp)).

Then ask: *"Make this app available on mobile with desk2app."* Store the server key as the Replit Secret `DESK2APP_API_KEY`.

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

Next: [quickstart](/docs/quickstart) · [MCP setup](/docs/mcp)
