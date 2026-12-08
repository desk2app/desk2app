---
title: desk2app security and privacy
description: How desk2app handles keys, domains, deep links, approvals and personal data. Your portal loads directly from your own server.
---
# Security and privacy

## Your portal stays yours
- The app loads your portal **directly from your own server**. Page content doesn't pass through desk2app.
- Your users log in to your portal as usual. desk2app never sees or stores their passwords.
- Only domains you have verified can be opened (HTTP file or DNS TXT record). Links to other sites open in the system browser.
- No JavaScript bridge: a portal can't call native phone functions.

## Keys and secrets
- API keys, device tokens and sessions are stored only as SHA-256 hashes. Webhook secrets are encrypted with AES-256-GCM.
- The MCP server never puts keys in the AI conversation. Logging in happens in your browser.
- Webhooks are signed (HMAC-SHA256 over timestamp and body), and old signatures are rejected.

## Notifications and approvals
- Deep links must be paths on your verified domain. The server and the app both check this.
- Approvals can be decided only once and expire. Face ID is checked on the phone; desk2app receives only the decision.
- Delivery statuses are honest: we never claim a delivery we can't verify.
- Don't put sensitive data in a notification's title or body, because it can show on the lock screen. Link to the page instead.

## Personal data
desk2app stores what pairing and notifications need: your users' ID in your portal and a display name, device push tokens, and notification history. History is deleted automatically after the retention period. Accounts can export and delete their data; app users can wipe all data from their phone.

Push delivery goes through Expo, Apple (APNs) and Google (FCM).

Report a vulnerability: info@digeo.nl
