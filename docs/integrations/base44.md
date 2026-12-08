---
title: Push notifications for Base44 apps without a store build per change (desk2app)
description: Use desk2app to open a Base44 app on iPhone with deep-link push notifications and Face ID approvals, as an alternative to building and submitting your own store app.
---
# desk2app for Base44 apps

Base44 can generate App Store and Play files for your app (Builder plan or higher). You submit them through your own App Store Connect and Play Console, and for push you supply your own APNs key and Firebase project ([Base44 docs](https://docs.base44.com/documentation/building-your-app/uploading-to-app-stores)). Changes to the native shell need a new build and review.

desk2app is the lighter option when your users mainly need **access on their phone plus notifications**: they open your Base44 app in the desk2app app. You don't need your own store account and there's no review per change.

## Setup

1. Base44 supports custom MCP servers for the AI chat while building (Builder plan or higher, [docs](https://docs.base44.com/documentation/account-and-billing/setting-up-a-custom-mcp)). Add `https://desk2app.digeo.nl/mcp`.
2. Ask: *"Make this app available on mobile with desk2app."*
3. Store `DESK2APP_API_KEY` as a backend secret and send notifications from a backend function.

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

**Which one to choose?** If you want your own app with your own name in the App Store, use Base44's mobile export. If you want your users on their phones today, with push and approvals, use desk2app.

Next: [quickstart](/docs/quickstart) · [MCP setup](/docs/mcp)
