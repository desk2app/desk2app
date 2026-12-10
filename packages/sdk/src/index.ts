// desk2app server-side SDK. Zero dependencies, works in Node 18+, Bun, Deno and edge runtimes with fetch + WebCrypto.
// NEVER use a project API key in browser/frontend code.

export interface Desk2AppOptions {
  /** Project API key (d2a_proj_...). Read it from an environment variable, never hard-code it. */
  apiKey?: string;
  /** Defaults to process.env.DESK2APP_API_URL or https://desk2app.digeo.nl */
  baseUrl?: string;
  fetch?: typeof fetch;
}

export interface SendNotificationInput {
  /** Your own user id for the recipient (the same id you used when creating the pairing link).
   *  For a project of type "system" (automation without a website) you may leave it out to reach everyone connected. */
  userId?: string;
  title: string;
  body?: string;
  /** Path inside your portal, e.g. "/leads/123". Must be on your verified domain. */
  deepLink?: string;
  category?: string;
  priority?: 'normal' | 'high';
  /** Same key within 24h = same notification (no duplicates). */
  dedupeKey?: string;
  /** Only needed when authenticating with an account token instead of a project key. */
  projectId?: string;
}

export interface Notification {
  id: string;
  status: string;
  kind: 'message' | 'approval';
  recipients: number;
  deliveries?: Array<{ id: string; status: string; receiptStatus: string | null; receivedAt: string | null; openedAt: string | null }>;
  decision?: string | null;
  decidedAt?: string | null;
}

export interface ApprovalInput extends Omit<SendNotificationInput, 'priority' | 'category'> {
  /** Defaults to [{id:'approve',label:'Approve'},{id:'reject',label:'Reject'}] */
  actions?: Array<{ id: string; label: string; destructive?: boolean }>;
  /** Seconds until the request expires. Default 86400 (24h). */
  expiresIn?: number;
  /** Require Face ID / biometrics on the phone before deciding. Default true. */
  requireBiometric?: boolean;
}

export interface PairingLink {
  code: string;
  url: string;
  expiresAt: string;
}

export class Desk2AppError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
    this.name = 'Desk2AppError';
  }
}

export class Desk2App {
  private apiKey: string;
  private baseUrl: string;
  private f: typeof fetch;

  constructor(opts: Desk2AppOptions = {}) {
    const env = typeof process !== 'undefined' ? process.env : ({} as Record<string, string | undefined>);
    this.apiKey = opts.apiKey ?? env.DESK2APP_API_KEY ?? '';
    this.baseUrl = (opts.baseUrl ?? env.DESK2APP_API_URL ?? 'https://desk2app.digeo.nl').replace(/\/$/, '');
    this.f = opts.fetch ?? fetch;
    if (!this.apiKey) throw new Error('desk2app: missing apiKey (set DESK2APP_API_KEY)');
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.f(this.baseUrl + path, {
      method,
      headers: { authorization: `Bearer ${this.apiKey}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) {
      const e = data?.error ?? {};
      throw new Desk2AppError(res.status, e.code ?? 'http_error', e.message ?? `HTTP ${res.status}`, e.details);
    }
    return data as T;
  }

  notifications = {
    send: (input: SendNotificationInput) => this.request<Notification>('POST', '/v1/notifications', input),
    get: (id: string) => this.request<Notification>('GET', `/v1/notifications/${encodeURIComponent(id)}`),
  };

  approvals = {
    request: (input: ApprovalInput) => this.request<Notification>('POST', '/v1/approvals', input),
    get: (id: string) => this.request<Notification>('GET', `/v1/approvals/${encodeURIComponent(id)}`),
  };

  pairing = {
    /** Create a one-time link/QR so `userId` can connect their phone. Show it only to that logged-in user. */
    create: (input: { userId: string; displayName?: string; projectId?: string }) =>
      this.request<PairingLink>('POST', '/v1/pairing-tokens', input),
  };

  connections = {
    list: (projectId?: string) =>
      this.request<{ connections: Array<{ id: string; userId: string | null; createdAt: string }> }>(
        'GET', `/v1/connections${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`),
    /** Disconnect every phone of this user from your project (e.g. when the user is removed). */
    revoke: (input: { userId: string; projectId?: string }) =>
      this.request<{ revoked: number }>('POST', '/v1/connections/revoke', input),
  };
}

export interface WebhookEvent {
  id: string;
  type: 'approval.decided' | 'test';
  createdAt: string;
  data: Record<string, unknown>;
}

/**
 * Verify a webhook from desk2app. Pass the RAW request body (string) and the `desk2app-signature` header.
 * Throws when the signature is invalid or older than `toleranceSeconds` (replay protection).
 */
export async function verifyWebhook(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string,
  toleranceSeconds = 300,
  now: number = Date.now(),
): Promise<WebhookEvent> {
  if (!signatureHeader) throw new Desk2AppError(400, 'missing_signature', 'Missing desk2app-signature header');
  const parts = Object.fromEntries(signatureHeader.split(',').map((p) => p.trim().split('=') as [string, string]));
  const t = Number(parts.t);
  if (!t || !parts.v1) throw new Desk2AppError(400, 'bad_signature', 'Malformed signature header');
  if (Math.abs(now / 1000 - t) > toleranceSeconds) throw new Desk2AppError(400, 'stale_signature', 'Signature timestamp outside tolerance');
  const expected = await hmacHex(secret, `${t}.${rawBody}`);
  if (!timingSafeEqualHex(expected, parts.v1)) throw new Desk2AppError(400, 'bad_signature', 'Invalid signature');
  return JSON.parse(rawBody) as WebhookEvent;
}

async function hmacHex(secret: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export default Desk2App;
