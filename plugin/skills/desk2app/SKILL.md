---
name: desk2app
description: Make a web app, CRM, dashboard or client portal available on iPhone/iPad with desk2app — push notifications that deep-link into the app, Face ID approvals for actions an AI agent wants to take, and pairing a phone by QR code. Use when the user wants their own web software on their phone, wants push notifications from their web app, or wants a human to approve agent actions.
---

# desk2app integration

desk2app is one iOS app (App Store) that opens the user's own web apps as tiles, delivers push notifications that open the right page, and lets the user approve actions with Face ID. The web app itself keeps running on the user's own server.

## Steps

1. Use the desk2app MCP tools (server `desk2app`, https://desk2app.com/mcp); `get_integration_instructions` returns the current step-by-step guide. The first call opens a browser window to log in to desk2app (OAuth); the user can create a free account there. If MCP is unavailable, use the REST API or `npm install @desk2app/sdk` (docs: https://desk2app.com/docs/quickstart).
2. Make sure the web app works on a 390px-wide screen first; fix the layout if it does not.
3. `create_project` with the app's https URL, then `verify_project_domain` (follow the instructions it returns: a file under `/.well-known/` or a DNS TXT record).
4. Create a project API key with `create_project_api_key`. The key is shown in the desk2app dashboard, never in chat. Store it server-side only as `DESK2APP_API_KEY` in `.env` (gitignored). Never put it in frontend code and never print it.
5. Add a "Connect mobile app" page for logged-in users: the server calls `pairing.create({ userId })` and shows the returned `url` as a link, a QR code (or `/p/<code>/qr.svg`) and the short `code`.
6. Send notifications where events happen: `notifications.send({ userId, title, body, deepLink: '/path' })`. Keep sensitive data out of title and body.
7. For approvals: `approvals.request({...})` and handle the signed webhook with `verifyWebhook(rawBody, signatureHeader, DESK2APP_WEBHOOK_SECRET)`. Only act after an `approved` decision.
8. Finish with `send_test_notification` and `check_integration_status` until it reports `ready: true`.

## Rules

- Never ask the user to paste API keys or passwords into the chat.
- Deep links must be paths on the verified domain.
- Do not build a JavaScript bridge from the web app to native phone features; desk2app does not offer one.

Docs: https://desk2app.com/docs/quickstart · MCP: https://desk2app.com/docs/mcp · OpenAPI: https://desk2app.digeo.nl/openapi.json
