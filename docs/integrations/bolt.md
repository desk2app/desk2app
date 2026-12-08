---
title: Push notifications and mobile access for Bolt apps (desk2app)
description: Make a Bolt (bolt.new) web app available on iPhone through the desk2app app, with deep-link push notifications and Face ID approvals, without building a separate Expo app.
---
# desk2app for Bolt apps

Bolt's official mobile path is a separate Expo project. You build it, then submit it to TestFlight and App Store review with your own Expo and Apple Developer accounts ([Bolt support](https://support.bolt.new/integrations/expo)).

If you already have a Bolt **web** app, desk2app lets your users open that same app in one iPhone app, with push notifications and approvals. You don't build a second app.

## Setup

1. **Connect the MCP server**: in Bolt, open the plus menu, then *Connectors*, then add a custom connector with name `desk2app` and URL `https://desk2app.digeo.nl/mcp` ([Bolt docs](https://support.bolt.new/building/using-bolt/connect-mcp)).
2. Ask Bolt: *"Make this app available on mobile with desk2app and send me a test notification."*
3. Create the server key in the [dashboard](https://desk2app.digeo.nl/dashboard) and store it as the server-side environment variable `DESK2APP_API_KEY`.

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

Bolt warns that every extra connector costs context and tokens. Enable desk2app while you set it up and turn it off afterwards. Your published app doesn't need MCP.

Next: [quickstart](/docs/quickstart) · [MCP setup](/docs/mcp)
