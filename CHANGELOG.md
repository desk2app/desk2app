# Changelog

All notable changes to desk2app (hosted service, iOS app, SDK and MCP server).

## 2026-12-10
- **Systems without a website**: n8n flows, cron jobs, GitHub Actions and agents can send notifications and approval requests (`type: "system"`, `userId` optional).
- n8n community node `n8n-nodes-desk2app`, GitHub Action `desk2app/notify-action`, examples repo `desk2app/examples`.
- `@desk2app/sdk` 1.0.1 and `@desk2app/mcp` 1.0.1.
- Claude Code plugin 1.1.1: README lists every MCP tool and what it can send, grant or revoke.
- iOS app: "Build your own" section in Settings.

## 2026-12-09
- Website moved to **desk2app.com**; the hosted MCP server is now `https://desk2app.com/mcp` (the old address keeps working).
- `@desk2app/sdk` 1.0.0 and `@desk2app/mcp` 1.0.0 published on npm.
- MCP tools carry annotations (title, read-only, destructive hints) and plain descriptions.
- Pairing QR code available as a standalone image (`/p/<code>/qr.svg`).
- Claude Code plugin and marketplace in this repository.

## 2026-12-08
- MCP server uses **OAuth 2.1** (PKCE, dynamic client registration, short-lived tokens, revocation). Add it as a custom connector in Claude or ChatGPT.
- Dashboard: "Connected AI tools" with disconnect.
- Listed in the official MCP Registry.

## 2026-12-07
- **desk2app 1.0 for iPhone and iPad on the App Store.**

## 2026-12-06
- Hosted MCP server (Streamable HTTP) and public docs.
- Demo portal in the app ("Try a demo portal").

## 2026-11-30
- First prototype: API (projects, domain verification, pairing, notifications, approvals, signed webhooks), MCP server, SDK and the mobile app.
