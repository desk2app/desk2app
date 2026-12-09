# Notifications on your iPhone from Zapier and Make

> Get a push notification on your iPhone from any Zap or Make scenario, and approve steps with Face ID. Works with Webhooks by Zapier and the Make HTTP module.

> **Before you start.** In your [desk2app dashboard](https://desk2app.digeo.nl/dashboard), choose **Add a system without a website**, give it a name, then **Create server key** and **Show pairing code**. Scan the code with the [desk2app app](https://apps.apple.com/app/desk2app/id6843775882) on your iPhone. Store the key as `DESK2APP_API_KEY` in your tool's secrets. Never paste it into a public workflow or repository.

## Zapier

Add the action **Webhooks by Zapier → POST**:

- URL: `https://desk2app.digeo.nl/v1/notifications`
- Payload type: `json`
- Data: `title` = your message, `body` = details
- Headers: `Authorization` = `Bearer YOUR_DESK2APP_API_KEY`

## Make

Add the module **HTTP → Make a request**: method `POST`, the same URL, header `Authorization: Bearer …`, body type `Raw`, content type `JSON`, and `{"title":"…","body":"…"}`.

## Approvals

Send `POST /v1/approvals` the same way. To continue after the decision, set the system's webhook to a **Catch Hook** (Zapier) or **Custom webhook** (Make) URL: desk2app calls it with the decision, and that second Zap or scenario does the follow-up.

More: [quickstart](/docs/quickstart) · [MCP server](/docs/mcp) · [all integrations](/integrations)
