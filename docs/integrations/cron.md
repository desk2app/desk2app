# Push notifications from a cron job or script

> One curl command sends a push notification from any script, cron job or server to your iPhone. No app to build.

> **Before you start.** In your [desk2app dashboard](https://desk2app.digeo.nl/dashboard), choose **Add a system without a website**, give it a name, then **Create server key** and **Show pairing code**. Scan the code with the [desk2app app](https://apps.apple.com/app/desk2app/id6843775882) on your iPhone. Store the key as `DESK2APP_API_KEY` in your tool's secrets. Never paste it into a public workflow or repository.

```bash
curl -sS -X POST https://desk2app.digeo.nl/v1/notifications \
  -H "Authorization: Bearer $DESK2APP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"title":"Backup finished","body":"42 GB · 3 min"}'
```

Only when something goes wrong:

```bash
0 3 * * * /usr/local/bin/backup.sh || curl -sS -X POST https://desk2app.digeo.nl/v1/notifications -H "Authorization: Bearer $DESK2APP_API_KEY" -H "Content-Type: application/json" -d '{"title":"Backup failed","body":"Check the server"}'
```

Avoid duplicate notifications with `"dedupeKey": "backup-2026-12-09"`: the same key within 24 hours is sent only once.

More: [quickstart](/docs/quickstart) · [MCP server](/docs/mcp) · [all integrations](/integrations)
