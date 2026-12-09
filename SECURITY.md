# Security policy

## Reporting a vulnerability

Please report security issues privately to **info@digeo.nl** with "desk2app security" in the subject. Do not open a public GitHub issue for vulnerabilities.

Include what you found, how to reproduce it and the impact you expect. We confirm receipt within 3 working days and keep you informed until it is fixed. We do not take legal action against good-faith research that respects user privacy, does not access other users' data beyond what is needed to show the issue, and does not disrupt the service.

## Scope

- The hosted API and MCP server (`desk2app.digeo.nl`, `desk2app.com/mcp`)
- The packages in this repository (`@desk2app/sdk`, `@desk2app/mcp`)
- The desk2app iOS app

## How desk2app protects data

API keys, device tokens and sessions are stored only as hashes; webhook secrets are encrypted at rest. Webhooks are signed (HMAC with timestamp). Deep links are restricted to the verified domain of a project. The MCP server uses OAuth 2.1 with PKCE and short-lived access tokens; keys are never shown in an AI chat. More: [docs/security.md](docs/security.md).
