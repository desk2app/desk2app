# desk2app plugin for Claude Code

Put your web apps, automations and AI agents on iPhone and iPad with [desk2app](https://desk2app.com): push notifications that open the right page, Face ID approvals, and QR pairing for your team or clients.

The plugin contains:
- **The desk2app MCP server** (`https://desk2app.com/mcp`, sign in with your desk2app account).
- **A skill** that tells Claude how to set up desk2app for a portal or a system without a website.

## What the server's tools can do

Plain overview of every tool, including the ones that **send**, **change access** or **delete/revoke** something. Claude Code asks for your permission before it runs a tool.

| Tool | What it does | Effect |
|---|---|---|
| `whoami`, `list_projects`, `get_project`, `get_usage`, `get_plan_limits`, `get_notification_status`, `check_integration_status`, `get_integration_instructions` | Read your account, projects, usage and delivery status | Read only |
| `create_project` | Creates a project (a portal with a website, or a system without one) in your desk2app account | Creates data |
| `update_project` | Changes a project's name, colour or start page | Changes data |
| `verify_project_domain` | Checks the DNS or file proof that you own the portal's domain | Read only |
| `create_project_api_key` | Creates a server key for a project. Anyone with this key can send notifications to the phones connected to that project | **Grants access** |
| `generate_pairing_link`, `connect_device` | Creates a QR/pairing link so a person can connect their iPhone to a project | **Grants access** |
| `send_test_notification` | **Sends a push notification** to the phones connected to a project | **Sends** |
| `request_approval` | **Sends an approval request**; the person approves or rejects with Face ID | **Sends** |
| `revoke_project_connection` | **Disconnects all phones of a person** from a project, so they no longer receive notifications | **Revokes access** |

The server cannot pay, publish to public sites, delete projects or read data inside your portals. It only works on the desk2app account you sign in with.

Privacy: https://desk2app.com/privacy · Terms: https://desk2app.com/terms · Support: info@digeo.nl
