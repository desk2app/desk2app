// desk2app MCP-server: tools waarmee een AI-assistent een integratie zelfstandig opzet.
// Veiligheid: geheime sleutels komen nooit in het gesprek; ze worden alleen naar een lokaal .env-bestand geschreven.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

export const NAME = 'desk2app';

export interface Options {
  apiUrl: string;
  /** Account-token of project-sleutel uit de omgeving (CI / handmatig). Anders: login via browser. */
  token?: string;
  credentialsFile?: string;
  fetch?: typeof fetch;
  /** Remote (gehoste) MCP: niets op schijf lezen of schrijven; token alleen in het geheugen van deze sessie. */
  remote?: boolean;
  /** Publiek adres voor links naar het dashboard (remote: apiUrl kan intern zijn). */
  publicUrl?: string;
}

type Json = Record<string, any>;

export class ApiClient {
  private token?: string;
  constructor(private o: Options) {
    this.token = o.token ?? (o.remote ? undefined : this.readCreds()?.token);
  }
  get credFile() { return this.o.credentialsFile ?? join(homedir(), `.${NAME}`, 'credentials.json'); }
  private readCreds(): { token: string; apiUrl: string } | undefined {
    try {
      const c = JSON.parse(readFileSync(this.credFile, 'utf8'));
      return c.apiUrl === this.o.apiUrl ? c : undefined;
    } catch { return undefined; }
  }
  saveToken(token: string) {
    if (this.o.remote) { this.token = token; return; }
    mkdirSync(dirname(this.credFile), { recursive: true });
    writeFileSync(this.credFile, JSON.stringify({ apiUrl: this.o.apiUrl, token }), { mode: 0o600 });
    this.token = token;
  }
  get loggedIn() { return !!this.token; }

  async call(method: string, path: string, body?: unknown, auth = true): Promise<Json> {
    if (auth && !this.token) throw new Error(`Not logged in. Call the "login" tool first (the user approves access in their browser).`);
    const res = await (this.o.fetch ?? fetch)(this.o.apiUrl + path, {
      method,
      headers: { ...(auth ? { authorization: `Bearer ${this.token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok && !(data?.error?.code === 'authorization_pending')) {
      throw new Error(`${data?.error?.code ?? res.status}: ${data?.error?.message ?? 'request failed'}`);
    }
    return data;
  }
}

/** Zet KEY=value in een .env-bestand (bestaande regel vervangen). Alleen .env-achtige bestanden. */
export function writeEnv(file: string, vars: Record<string, string>): { file: string; gitignored: boolean | null } {
  const abs = resolve(file);
  if (!/^\.env(\.[\w-]+)?$/.test(basename(abs)) && !basename(abs).endsWith('.env')) {
    throw new Error('envFile must be a .env file (e.g. /path/to/project/.env or .env.local)');
  }
  let content = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  for (const [k, v] of Object.entries(vars)) {
    const line = `${k}=${v}`;
    const re = new RegExp(`^${k}=.*$`, 'm');
    content = re.test(content) ? content.replace(re, line) : content + (content && !content.endsWith('\n') ? '\n' : '') + line + '\n';
  }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
  try { chmodSync(abs, 0o600); } catch { /* */ }
  let gitignored: boolean | null = null;
  const gi = join(dirname(abs), '.gitignore');
  if (existsSync(gi)) gitignored = readFileSync(gi, 'utf8').split(/\r?\n/).some((l) => l.trim() && (basename(abs).startsWith(l.trim().replace(/\*.*$/, '')) || l.trim() === basename(abs)));
  return { file: abs, gitignored };
}

const text = (o: unknown) => ({ content: [{ type: 'text' as const, text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }] });

export const INSTRUCTIONS = `# Integrating ${NAME} (for AI assistants)

Goal: make the user's existing web software (portal/CRM/dashboard) available in the ${NAME} mobile app, with push notifications that open the right page.

Steps:
1. login (user approves in browser) → list_projects / create_project with the portal's public https URL.
2. Check that the portal works on a 390px-wide phone screen (responsive layout, no hover-only menus). Fix that first if needed.
3. verify_project_domain: write the verification file into the app's public/static folder (pass publicDir), deploy, then verify.
4. create_project_api_key with envFile → the key is written to the server's .env as DESK2APP_API_KEY (never into frontend code or the chat).
5. Add a "Connect mobile app" button on a page for logged-in users. Server-side: POST /v1/pairing-tokens {userId} → show the returned url as a link + QR code (and the code). Inside the ${NAME} app, tapping that link pairs automatically.
6. Send notifications from the server where events happen:
   POST /v1/notifications {userId, title, body, deepLink:"/path/in/portal"}   (Authorization: Bearer $DESK2APP_API_KEY)
   or with the SDK: new Desk2App().notifications.send({...}).
   Do NOT put sensitive personal or confidential data in title/body (Apple guideline 4.5.4); use a deep link to show details after opening.
7. Optional approvals (human-in-the-loop for AI actions): POST /v1/approvals {userId, title, body, deepLink} and configure_webhooks to receive {type:"approval.decided", data:{decision}}. Verify the desk2app-signature header (HMAC-SHA256 of "<t>.<rawBody>").
8. send_test_notification and check_integration_status until "ready": true.

Rules: never log or print API keys; userId = the portal's own user id; deep links must be paths on the verified domain.

## Systems without a website (automations, scripts, scheduled jobs, AI agents)
For n8n, Zapier, Make, GitHub Actions, cron jobs or an agent that has no web page of its own:
1. create_project {name, type:"system"} — no url, no domain verification.
2. The user creates a server key and connects their phone in the dashboard (project page → "Show pairing code"), or use generate_pairing_link {userId:"owner"}.
3. POST /v1/notifications {title, body} — without userId it reaches everyone connected to the system. deepLink may be a full https URL (opens in the browser), e.g. the run or record in the other tool.
4. Approvals: POST /v1/approvals {title, actions:[{id:"approve",label:"Approve"},{id:"reject",label:"Reject",destructive:true}]} → poll GET /v1/approvals/<id> until "decision" is set, or configure a webhook (any public https URL, e.g. an n8n webhook).
`;

export function createServer(o: Options) {
  const api = new ApiClient(o);
  const site = (o.publicUrl ?? o.apiUrl).replace(/\/$/, '');
  const server = new McpServer({ name: NAME, version: '0.1.0' }, { instructions: INSTRUCTIONS });
  let pendingLogin: { deviceCode: string; userCode: string; url: string; expires: number } | undefined;

  // Titel + annotaties per tool (eis van de Claude- en ChatGPT-directory): readOnlyHint voor alleen-lezen,
  // destructiveHint voor alles wat iets wijzigt of verstuurt. openWorldHint false: alles blijft binnen het eigen account.
  const META: Record<string, { title: string; readOnly: boolean }> = {
    login: { title: 'Log in to desk2app', readOnly: false },
    whoami: { title: 'Show account', readOnly: true },
    list_projects: { title: 'List portals', readOnly: true },
    get_project: { title: 'Get portal details', readOnly: true },
    create_project: { title: 'Add a portal', readOnly: false },
    update_project: { title: 'Update a portal', readOnly: false },
    verify_project_domain: { title: 'Verify portal domain', readOnly: false },
    create_project_api_key: { title: o.remote ? 'Get API key instructions' : 'Create server API key', readOnly: !!o.remote },
    configure_webhooks: { title: 'Configure approval webhook', readOnly: false },
    generate_pairing_link: { title: 'Create phone pairing link', readOnly: false },
    connect_device: { title: 'Connect a phone', readOnly: false },
    send_test_notification: { title: 'Send test notification', readOnly: false },
    request_approval: { title: 'Request Face ID approval', readOnly: false },
    get_notification_status: { title: 'Get notification status', readOnly: true },
    check_integration_status: { title: 'Check integration status', readOnly: true },
    get_usage: { title: 'Get usage', readOnly: true },
    get_plan_limits: { title: 'Get plan limits', readOnly: true },
    revoke_project_connection: { title: 'Disconnect a user\'s phones', readOnly: false },
    get_integration_instructions: { title: 'Get integration instructions', readOnly: true },
  };
  const rawRegister = server.registerTool.bind(server) as any;
  (server as any).registerTool = (name: string, cfg: any, cb: any) => {
    const m = META[name] ?? { title: name, readOnly: false };
    return rawRegister(name, { ...cfg, title: m.title, annotations: { title: m.title, readOnlyHint: m.readOnly, destructiveHint: !m.readOnly, idempotentHint: m.readOnly, openWorldHint: false } }, cb);
  };

  if (!o.remote) server.registerTool('login', {
    description: `Log in to ${NAME}. Returns a URL and code the USER must open and approve in their browser (account creation is free). Call again after the user approved to finish. Never asks for passwords or keys in chat.`,
    inputSchema: {},
  }, async () => {
    if (api.loggedIn && !pendingLogin) {
      try { const me = await api.call('GET', '/v1/me'); return text(`Already logged in as ${me.account.email} (${me.account.plan} plan).`); } catch { /* token ongeldig: opnieuw */ }
    }
    if (!pendingLogin || pendingLogin.expires < Date.now()) {
      const s = await api.call('POST', '/v1/auth/device/start', { clientName: 'AI assistant (MCP)' }, false);
      pendingLogin = { deviceCode: s.deviceCode, userCode: s.userCode, url: s.verificationUriComplete, expires: Date.now() + s.expiresIn * 1000 };
    }
    const deadline = Date.now() + 45_000;
    while (Date.now() < deadline) {
      const r = await api.call('POST', '/v1/auth/device/token', { deviceCode: pendingLogin.deviceCode }, false);
      if (r.accessToken) {
        api.saveToken(r.accessToken);
        pendingLogin = undefined;
        const me = await api.call('GET', '/v1/me');
        return text(o.remote ? `Logged in as ${me.account.email}. Access is kept for this MCP session only.` : `Logged in as ${me.account.email}. Credentials stored locally in ${api.credFile} (not shown).`);
      }
      await new Promise((res) => setTimeout(res, 3000));
    }
    return text(`Ask the user to open ${pendingLogin.url} and approve access (code ${pendingLogin.userCode}). Then call "login" again.`);
  });

  server.registerTool('whoami', { description: 'Show the logged-in account and plan.', inputSchema: {} }, async () => text(await api.call('GET', '/v1/me')));

  server.registerTool('list_projects', { description: 'List projects (connected portals) in the account.', inputSchema: {} }, async () => text(await api.call('GET', '/v1/projects')));

  server.registerTool('get_project', { description: 'Get one project incl. verification instructions.', inputSchema: { projectId: z.string() } },
    async ({ projectId }) => text(await api.call('GET', `/v1/projects/${projectId}`)));

  server.registerTool('create_project', {
    description: 'Register a project. type "portal" (default): a web app with a public https url that opens in the mobile app (url required, domain verification follows). type "system": an automation, script, scheduled job or AI agent without a website (n8n, Zapier, Make, GitHub Actions, cron); no url and no domain verification, it only sends notifications and approval requests. Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { name: z.string().max(80), type: z.enum(['portal', 'system']).optional(), url: z.string().optional(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), logoUrl: z.string().url().optional(), logoutPath: z.string().optional() },
  }, async (a) => text(await api.call('POST', '/v1/projects', a)));

  server.registerTool('update_project', {
    description: 'Update name, brand color, logo, start path, logout path, or whether the portal is listed in the public portal index (publicListing, default off). Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { projectId: z.string(), name: z.string().optional(), color: z.string().optional(), logoUrl: z.string().nullable().optional(), logoutPath: z.string().nullable().optional(), startPath: z.string().optional(), publicListing: z.boolean().optional() },
  }, async ({ projectId, ...b }) => text(await api.call('PATCH', `/v1/projects/${projectId}`, b)));

  server.registerTool('verify_project_domain', {
    description: 'Verify domain ownership. If publicDir is given (the folder served at the site root, e.g. ./public), the verification file is written there first; verification succeeds once that file is deployed. DNS TXT is the alternative.',
    inputSchema: { projectId: z.string(), publicDir: z.string().optional() },
  }, async ({ projectId, publicDir }) => {
    const p = await api.call('GET', `/v1/projects/${projectId}`);
    if (p.verified) return text('Domain already verified.');
    let wrote = '';
    if (publicDir && o.remote) {
      wrote = `Create the file /.well-known/desk2app-verify.txt in the site's public folder with exactly this content: ${p.verification.http.content}\nDeploy the site so it is reachable at ${p.verification.http.url}.\n`;
    } else if (publicDir) {
      const f = join(resolve(publicDir), '.well-known', `${NAME}-verify.txt`);
      mkdirSync(dirname(f), { recursive: true });
      writeFileSync(f, p.verification.http.content + '\n');
      wrote = `Wrote ${f}. Deploy the site so it is reachable at ${p.verification.http.url}.\n`;
    }
    const r = await api.call('POST', `/v1/projects/${projectId}/verify`);
    return text(r.verified ? `${wrote}Verified via ${r.method}.` : { note: `${wrote}Not verified yet.`, ...r });
  });

  if (o.remote) server.registerTool('create_project_api_key', {
    description: 'How to get a server-side API key. For safety the hosted MCP never puts keys in the conversation: the user creates the key in the dashboard and stores it as the secret DESK2APP_API_KEY (server-side only, e.g. Lovable/Bolt/Replit secrets or the server .env).',
    inputSchema: { projectId: z.string() },
  }, async ({ projectId }) => text(`Ask the user to open ${site}/dashboard/projects/${encodeURIComponent(projectId)}, click "Create API key", and store it as the secret DESK2APP_API_KEY (and DESK2APP_API_URL=${site}) in the app's server-side secrets. Never put it in frontend code.`));
  else server.registerTool('create_project_api_key', {
    description: 'Create a server-side API key and write it to a .env file (DESK2APP_API_KEY + DESK2APP_API_URL). The key is NOT returned to the conversation. Make sure the .env file is gitignored and never used in frontend code.',
    inputSchema: { projectId: z.string(), envFile: z.string().describe('Absolute path to the server .env file'), name: z.string().optional() },
  }, async ({ projectId, envFile, name }) => {
    const k = await api.call('POST', `/v1/projects/${projectId}/keys`, { name: name ?? 'server' });
    const w = writeEnv(envFile, { DESK2APP_API_KEY: k.key, DESK2APP_API_URL: o.apiUrl });
    return text({ written: w.file, keyId: k.id, prefix: k.prefix, gitignored: w.gitignored, warning: w.gitignored === false ? 'Add this .env file to .gitignore!' : undefined });
  });

  if (!o.remote) server.registerTool('configure_webhooks', {
    description: 'Set the webhook URL (must be on the verified domain) that receives approval decisions. The signing secret is written to envFile as DESK2APP_WEBHOOK_SECRET, not returned.',
    inputSchema: { projectId: z.string(), url: z.string().describe('Path or URL on the portal, e.g. /api/desk2app/webhook'), envFile: z.string() },
  }, async ({ projectId, url, envFile }) => {
    const r = await api.call('PUT', `/v1/projects/${projectId}/webhook`, { url });
    const w = writeEnv(envFile, { DESK2APP_WEBHOOK_SECRET: r.secret });
    return text({ webhookUrl: r.webhookUrl, signatureHeader: r.header, secretWrittenTo: w.file, gitignored: w.gitignored });
  });

  server.registerTool('generate_pairing_link', {
    description: 'Create a one-time link/code (10 min) that connects a user\'s phone to the project. userId = the user id in the portal. Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { projectId: z.string(), userId: z.string(), displayName: z.string().optional() },
  }, async (a) => text(await api.call('POST', '/v1/pairing-tokens', a)));

  server.registerTool('connect_device', {
    description: 'Connect the user\'s phone using the link code shown in the mobile app ("Let my AI connect"). userId = the user\'s id in the portal.',
    inputSchema: { projectId: z.string(), code: z.string(), userId: z.string() },
  }, async (a) => text(await api.call('POST', '/v1/device-links/claim', a)));

  server.registerTool('send_test_notification', {
    description: 'Send a test push notification to a connected user. deepLink = path in the portal to open (for a system: a full https URL, or leave empty). For a system, omit userId to reach everyone connected. Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { projectId: z.string(), userId: z.string().optional(), title: z.string().default('Test from your AI assistant'), body: z.string().optional(), deepLink: z.string().optional() },
  }, async (a) => text(await api.call('POST', '/v1/notifications', a)));

  server.registerTool('request_approval', {
    description: 'Sends an approval request to the phone of a user (for a system, omit userId to ask everyone connected; the first decision counts); the user approves or rejects with Face ID. Returns a notification id; the decision appears in the status of that notification. Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { projectId: z.string(), userId: z.string().optional(), title: z.string(), body: z.string().optional(), deepLink: z.string().optional() },
  }, async (a) => text(await api.call('POST', '/v1/approvals', a)));

  server.registerTool('get_notification_status', {
    description: 'Delivery status of a notification or decision of an approval.',
    inputSchema: { projectId: z.string(), id: z.string() },
  }, async ({ projectId, id }) => text(await api.call('GET', `/v1/notifications/${id}?projectId=${encodeURIComponent(projectId)}`)));

  server.registerTool('check_integration_status', {
    description: 'Checklist: domain verified, API key, phone connected, first notification.',
    inputSchema: { projectId: z.string() },
  }, async ({ projectId }) => text(await api.call('GET', `/v1/projects/${projectId}/status`)));

  server.registerTool('get_usage', { description: 'Usage this month vs. plan limits.', inputSchema: {} }, async () => text(await api.call('GET', '/v1/usage')));
  server.registerTool('get_plan_limits', { description: 'Limits and features of the current plan.', inputSchema: {} }, async () => text(await api.call('GET', '/v1/plan-limits')));

  server.registerTool('revoke_project_connection', {
    description: 'Disconnects all phones of a user from a project (e.g. the user left the company). The phones must be paired again afterwards. Uses the desk2app REST API (docs: https://desk2app.com/docs/quickstart).',
    inputSchema: { projectId: z.string(), userId: z.string() },
  }, async (a) => text(await api.call('POST', '/v1/connections/revoke', a)));

  server.registerTool('get_integration_instructions', {
    description: 'Step-by-step instructions and code examples for integrating this project.',
    inputSchema: { framework: z.string().optional().describe('e.g. nextjs, express, supabase-edge, python') },
  }, async () => text(INSTRUCTIONS + `\nAPI base URL: ${site}\nOpenAPI: ${site}/openapi.json\nQuickstart: ${site}/docs/quickstart.md\n`));

  return { server, api };
}
