---
title: desk2app for Claude Code: put the app you built on your phone, with push notifications
description: Add the desk2app MCP server to Claude Code with one command. Claude registers your app, verifies the domain, adds phone pairing and sends a test push that deep-links into your app.
---
# desk2app for Claude Code

```bash
claude mcp add --transport http desk2app https://desk2app.digeo.nl/mcp
```

Or install the **desk2app plugin** (MCP server plus a skill that knows the integration steps):

```bash
/plugin marketplace add desk2app/desk2app
/plugin install desk2app@desk2app
```

Then, in your project: *"Make this app available on mobile with desk2app."*

Claude will:

1. Log you in. It shows a link and you approve in your browser; no key goes into the chat.
2. Register the project with your app's public https URL.
3. Check that your pages work at phone width (390px). Hover-only menus and fixed sidebars break on mobile.
4. Write `.well-known/desk2app-verify.txt` to your public folder and verify after you deploy.
5. Add a **Connect mobile app** button: a server route that calls `POST /v1/pairing-tokens` and shows a link and QR code.
6. Add notifications where events happen in your code, for example a new order or a failed job, each with a `deepLink` to the right page.
7. Send a test notification and run `check_integration_status` until it reports ready.

## Human in the loop for agents

If your app runs AI agents, call `POST /v1/approvals` before a risky action, such as sending an email to a customer or paying an invoice. The user approves or rejects on their phone with Face ID, and your webhook receives `approval.decided`.

## Agent skill

The repository includes a skill (`skills/desk2app/SKILL.md`) that tells the agent when and how to use desk2app.

Next: [MCP setup for other tools](/docs/mcp) · [quickstart](/docs/quickstart)
