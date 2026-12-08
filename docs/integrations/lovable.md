---
title: Push notifications and a mobile app for Lovable apps (desk2app)
description: Open your Lovable app on your iPhone in the desk2app app, send push notifications that deep-link to a page, and add Face ID approvals. No separate App Store submission per app.
---
# desk2app for Lovable apps

Lovable builds web apps. As of December 2026 it has no built-in flow to publish your project to the App Store or Google Play. The usual routes are a PWA or wrapping each app with Capacitor or a wrapper service, which means your own developer accounts and a store review per app.

desk2app takes another route. Your Lovable app stays a web app on its own domain, and your users open it inside **one** existing iPhone app with push notifications and Face ID approvals.

## Setup

1. **Add the MCP server to Lovable** (optional, for the build chat): in Lovable's integrations, choose *Add custom → MCP server* and enter `https://desk2app.digeo.nl/mcp`. Then ask: *"Make this app available on mobile with desk2app."*
2. **Verify your domain**: the assistant adds `public/.well-known/desk2app-verify.txt` and you publish.
3. **Store the server key as a secret**: create the key in the [dashboard](https://desk2app.digeo.nl/dashboard) and add it as `DESK2APP_API_KEY` in your backend's secrets, for example a Supabase Edge Function secret. Never put it in frontend code.
4. **Add a "Connect mobile app" button** for logged-in users. It calls your backend, which calls `POST /v1/pairing-tokens` and shows the returned link and QR code.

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

## Good to know

- Lovable's own mobile app (iOS/Android, since April 2026) is for *building* with Lovable from your phone. It does not run your published app as an app for your users.
- Lovable lists integration types in its docs, including custom MCP servers: [docs.lovable.dev/integrations](https://docs.lovable.dev/integrations/introduction).

Next: [quickstart](/docs/quickstart) · [MCP setup](/docs/mcp)
