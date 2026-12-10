# Push notifications and Face ID approvals for n8n workflows

> Send a push notification to your iPhone from any n8n workflow, or pause a workflow until you approve it with Face ID. One HTTP Request node.

> **Before you start.** In your [desk2app dashboard](https://desk2app.digeo.nl/dashboard), choose **Add a system without a website**, give it a name, then **Create server key** and **Show pairing code**. Scan the code with the [desk2app app](https://apps.apple.com/app/desk2app/id6843775882) on your iPhone. Store the key as `DESK2APP_API_KEY` in your tool's secrets. Never paste it into a public workflow or repository.

## The quickest way: the desk2app node

In n8n, go to **Settings → Community nodes → Install** and enter `n8n-nodes-desk2app`. Then add the **desk2app** node to any workflow:

- **Notification → Send**: push notification with title, text, optional link and priority.
- **Approval → Request** and **Approval → Get**: ask for approval with Face ID and read the decision.

Create a **desk2app API** credential with your server key. The node also works as a tool for n8n AI Agents, so an agent can ask you before it acts. Source: [desk2app/n8n-nodes-desk2app](https://github.com/desk2app/n8n-nodes-desk2app). Prefer an importable example? Use the [example workflow](https://github.com/desk2app/examples/tree/main/n8n).

Without the node, a plain **HTTP Request** node works too:

## Send a notification

Add an **HTTP Request** node:

- Method: `POST`
- URL: `https://desk2app.digeo.nl/v1/notifications`
- Authentication: Header Auth, name `Authorization`, value `Bearer {{ $env.DESK2APP_API_KEY }}`
- Body (JSON):

```json
{ "title": "New order #{{ $json.orderId }}", "body": "{{ $json.customer }} · €{{ $json.total }}", "deepLink": "https://your-n8n.example.com/workflow/{{ $workflow.id }}" }
```

Without `userId` the notification goes to everyone connected to this system. `deepLink` is optional; a full https link opens in the browser when you tap the notification.

## Ask for approval before the next step

1. **HTTP Request** → `POST https://desk2app.digeo.nl/v1/approvals` with:

```json
{ "title": "Send quote to {{ $json.customer }}?", "body": "€{{ $json.total }} excl. VAT", "actions": [{ "id": "send", "label": "Send" }, { "id": "cancel", "label": "Cancel", "destructive": true }] }
```

2. **Wait** node: 30 seconds.
3. **HTTP Request** → `GET https://desk2app.digeo.nl/v1/approvals/{{ $('Request approval').item.json.id }}`
4. **IF** node: `status` is `pending` → loop back to Wait. Otherwise continue.
5. **IF** node: `decision` equals `send` → run the rest of the workflow.

The person approves on their iPhone with Face ID. Requests expire after 24 hours by default (`status` becomes `expired`).

*Prefer no polling?* Set a webhook on the system (any public https URL, for example an n8n **Webhook** trigger). desk2app then posts `{"type":"approval.decided","data":{"approvalId":"…","decision":"send"}}`, signed with the `desk2app-signature` header.

More: [quickstart](/docs/quickstart) · [MCP server](/docs/mcp) · [all integrations](/integrations)
