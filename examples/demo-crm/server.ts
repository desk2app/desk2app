// Voorbeeld-CRM: laat een complete desk2app-integratie zien. Ook het demoportaal voor de App Store-review.
// Integratiepunten zijn gemarkeerd met "desk2app:".
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import formbody from '@fastify/formbody';
import QRCode from 'qrcode';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Desk2App, verifyWebhook, Desk2AppError } from '@desk2app/sdk';

const here = dirname(fileURLToPath(import.meta.url));
const dataFile = join(process.env.APP_DATA ?? join(here, 'data'), 'crm.json');
const PORT = Number(process.env.PORT ?? process.env.APP_POORT ?? 4000);
const PUBLIC_DEMO = process.env.PUBLIC_DEMO !== 'false'; // niet-ingelogde bezoekers zien een alleen-lezen gastweergave

interface User { id: string; name: string; email: string; password: string }
interface Lead { id: number; company: string; contact: string; note: string; value: number; owner: string; createdAt: string; quote?: { status: 'draft' | 'awaiting_approval' | 'sent' | 'rejected'; approvalId?: string; amount: number } }
interface Data { users: User[]; leads: Lead[] }

function load(): Data {
  if (!existsSync(dataFile)) {
    mkdirSync(dirname(dataFile), { recursive: true });
    const seed: Data = {
      // Demo-accounts van dit voorbeeld (geen echte gegevens)
      users: [
        { id: 'u_anna', name: 'Anna de Vries', email: 'anna@demo.test', password: 'demo1234' },
        { id: 'u_bram', name: 'Bram Jansen', email: 'bram@demo.test', password: 'demo1234' },
      ],
      leads: [
        { id: 1, company: 'Jansen Bouw B.V.', contact: 'Peter Jansen', note: 'Wants a quote for 12 workstations.', value: 4850, owner: 'u_anna', createdAt: new Date().toISOString(), quote: { status: 'draft', amount: 4850 } },
        { id: 2, company: 'Bakkerij Smit', contact: 'Sanne Smit', note: 'Interested in the maintenance plan.', value: 1200, owner: 'u_bram', createdAt: new Date().toISOString() },
      ],
    };
    writeFileSync(dataFile, JSON.stringify(seed, null, 2));
  }
  return JSON.parse(readFileSync(dataFile, 'utf8'));
}
let db = load();
const save = () => writeFileSync(dataFile, JSON.stringify(db, null, 2));
const sessions = new Map<string, string>(); // sessie → userId

// desk2app: één client, sleutel uit de server-omgeving
const d2a = process.env.DESK2APP_API_KEY ? new Desk2App() : null;

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const eur = (n: number) => '€' + n.toLocaleString('nl-NL');
const layout = (title: string, user: User | null, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Demo CRM</title><style>
*{box-sizing:border-box}body{margin:0;font:15px/1.5 -apple-system,system-ui,sans-serif;background:#f6f7f9;color:#0f172a}
header{background:#0f766e;color:#fff;padding:14px 18px;display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:space-between;align-items:center}header nav{display:flex;flex-wrap:wrap;gap:6px 16px}header nav a{margin-left:0!important}header a{color:#fff;text-decoration:none;font-weight:600}
nav a{margin-left:14px;font-weight:500;opacity:.9}main{max-width:760px;margin:0 auto;padding:18px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;margin-bottom:14px}
a{color:#0f766e}.btn{display:inline-block;background:#0f766e;color:#fff;border:0;border-radius:9px;padding:10px 14px;font:600 15px inherit;text-decoration:none;cursor:pointer}
.btn.sec{background:#fff;color:#0f172a;border:1px solid #d1d5db}input,textarea{width:100%;padding:10px;border:1px solid #d1d5db;border-radius:9px;font:inherit;margin:4px 0 10px}
.muted{color:#64748b}.pill{font-size:12px;padding:2px 8px;border-radius:99px;background:#ecfeff;color:#0e7490;font-weight:600}.code{font:700 24px ui-monospace,monospace;letter-spacing:.08em}
.qr svg{width:200px;height:200px}.lead{display:flex;justify-content:space-between;gap:10px;text-decoration:none;color:inherit}
</style></head><body><header><a href="/leads">Demo CRM</a><nav>${user ? `<a href="/leads">Leads</a><a href="/mobile">Mobile app</a><a href="/logout">Log out</a>` : '<a href="/login">Log in</a>'}</nav></header>
<main>${body}</main></body></html>`;

const app = Fastify({ logger: false });
await app.register(cookie);
await app.register(formbody);
// webhook heeft de RAW body nodig voor de handtekening
app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => done(null, body));

const currentUser = (req: any): User | null => {
  const uid = sessions.get(req.cookies?.crm_session ?? '');
  return db.users.find((u) => u.id === uid) ?? null;
};
const guest: User = { id: 'guest', name: 'Guest', email: '', password: '' };
const viewer = (req: any) => currentUser(req) ?? (PUBLIC_DEMO ? guest : null);

// desk2app: domeinverificatie
app.get('/.well-known/desk2app-verify.txt', async (_req, reply) => {
  if (!process.env.DESK2APP_VERIFY_TOKEN) return reply.code(404).send('not configured');
  return reply.type('text/plain').send(process.env.DESK2APP_VERIFY_TOKEN + '\n');
});

app.get('/', async (_req, reply) => reply.redirect('/leads'));

app.get('/login', async (req: any, reply) => reply.type('text/html').send(layout('Log in', null, `<div class="card"><h2>Log in</h2>
  <form method="post"><input type="hidden" name="next" value="${esc(req.query.next ?? '/leads')}"><label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" required></label><button class="btn">Log in</button></form>
  <p class="muted">Demo accounts: anna@demo.test / bram@demo.test, password demo1234</p></div>`)));

app.post('/login', async (req: any, reply) => {
  const u = db.users.find((x) => x.email === String(req.body.email).toLowerCase() && x.password === req.body.password);
  if (!u) return reply.type('text/html').code(401).send(layout('Log in', null, '<div class="card">Wrong email or password. <a href="/login">Try again</a></div>'));
  const sid = randomBytes(24).toString('base64url');
  sessions.set(sid, u.id);
  reply.setCookie('crm_session', sid, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 30 * 86400 });
  const next = typeof req.body.next === 'string' && req.body.next.startsWith('/') && !req.body.next.startsWith('//') ? req.body.next : '/leads';
  return reply.redirect(next, 303);
});
app.get('/logout', async (req: any, reply) => { sessions.delete(req.cookies?.crm_session ?? ''); reply.clearCookie('crm_session', { path: '/' }); return reply.redirect('/login'); });

app.get('/leads', async (req, reply) => {
  const u = viewer(req); if (!u) return reply.redirect('/login?next=/leads');
  const leads = [...db.leads].sort((a, b) => b.id - a.id);
  return reply.type('text/html').send(layout('Leads', u, `
    ${u === guest ? '<div class="card muted">You are viewing the public demo as a guest. <a href="/login">Log in</a> to create leads.</div>' : ''}
    <div style="display:flex;justify-content:space-between;align-items:center"><h2>Leads</h2>${u !== guest ? '<a class="btn" href="/leads/new">New lead</a>' : ''}</div>
    ${leads.map((l) => `<div class="card"><a class="lead" href="/leads/${l.id}"><div><b>${esc(l.company)}</b><div class="muted">${esc(l.contact)} · ${esc(db.users.find((x) => x.id === l.owner)?.name)}</div></div><div>${eur(l.value)}</div></a></div>`).join('')}`));
});

app.get('/leads/new', async (req, reply) => {
  const u = currentUser(req); if (!u) return reply.redirect('/login?next=/leads/new');
  return reply.type('text/html').send(layout('New lead', u, `<div class="card"><h2>New lead</h2><form method="post" action="/leads">
    <label>Company<input name="company" required></label><label>Contact<input name="contact" required></label><label>Value (€)<input name="value" type="number" value="1000"></label>
    <label>Note<textarea name="note"></textarea></label><label>Owner<select name="owner">${db.users.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label><br><br>
    <button class="btn">Save lead</button></form></div>`));
});

app.post('/leads', async (req: any, reply) => {
  const u = currentUser(req); if (!u) return reply.redirect('/login', 303);
  const lead: Lead = { id: Math.max(0, ...db.leads.map((l) => l.id)) + 1, company: String(req.body.company).slice(0, 100), contact: String(req.body.contact).slice(0, 100),
    note: String(req.body.note ?? '').slice(0, 1000), value: Number(req.body.value) || 0, owner: db.users.some((x) => x.id === req.body.owner) ? req.body.owner : u.id,
    createdAt: new Date().toISOString(), quote: { status: 'draft', amount: Number(req.body.value) || 0 } };
  db.leads.push(lead); save();
  // desk2app: melding naar de eigenaar, opent direct deze lead. Geen gevoelige details in de tekst.
  if (d2a) {
    await d2a.notifications.send({ userId: lead.owner, title: `New lead: ${lead.company}`, body: 'Tap to open the lead.', deepLink: `/leads/${lead.id}`, dedupeKey: `lead-${lead.id}` })
      .catch((e: Desk2AppError) => app.log.warn(`desk2app: ${e.code} ${e.message}`));
  }
  return reply.redirect(`/leads/${lead.id}`, 303);
});

app.get('/leads/:id', async (req: any, reply) => {
  const u = viewer(req); if (!u) return reply.redirect(`/login?next=/leads/${encodeURIComponent(req.params.id)}`);
  const l = db.leads.find((x) => x.id === Number(req.params.id));
  if (!l) return reply.code(404).type('text/html').send(layout('Not found', u, '<div class="card">Lead not found.</div>'));
  const q = l.quote;
  return reply.type('text/html').send(layout(l.company, u, `<p><a href="/leads">← Leads</a></p><div class="card"><h2>${esc(l.company)}</h2>
    <p>${esc(l.contact)} · ${eur(l.value)}</p><p class="muted">${esc(l.note)}</p><p class="muted">Owner: ${esc(db.users.find((x) => x.id === l.owner)?.name)}</p></div>
    ${q ? `<div class="card"><h3>Quote ${eur(q.amount)}</h3><p>Status: <span class="pill">${esc(q.status.replace('_', ' '))}</span></p>
      ${u !== guest && (q.status === 'draft' || q.status === 'rejected') ? `<form method="post" action="/leads/${l.id}/ai-send-quote"><button class="btn">AI agent: send quote (asks approval on phone)</button></form>` : ''}</div>` : ''}`));
});

// desk2app: AI-agent vraagt toestemming; besluit komt via webhook terug
app.post('/leads/:id/ai-send-quote', async (req: any, reply) => {
  const u = currentUser(req); if (!u) return reply.redirect('/login', 303);
  const l = db.leads.find((x) => x.id === Number(req.params.id));
  if (!l?.quote || !d2a) return reply.redirect(`/leads/${req.params.id}`, 303);
  try {
    const r = await d2a.approvals.request({ userId: l.owner, title: `Send quote to ${l.company}?`, body: `Quote of ${eur(l.quote.amount)}. Approve to send.`, deepLink: `/leads/${l.id}` });
    l.quote.status = 'awaiting_approval'; l.quote.approvalId = r.id; save();
  } catch (e) { app.log.warn(`desk2app: ${(e as Error).message}`); }
  return reply.redirect(`/leads/${l.id}`, 303);
});

app.post('/api/desk2app/webhook', async (req: any, reply) => {
  try {
    const evt = await verifyWebhook(req.body as string, req.headers['desk2app-signature'], process.env.DESK2APP_WEBHOOK_SECRET ?? '');
    if (evt.type === 'approval.decided') {
      const l = db.leads.find((x) => x.quote?.approvalId === evt.data.approvalId);
      if (l?.quote) { l.quote.status = evt.data.decision === 'approve' ? 'sent' : 'rejected'; save(); }
    }
    return { ok: true };
  } catch (e) {
    return reply.code(400).send({ error: (e as Error).message });
  }
});

// desk2app: "Koppel mobiele app" — QR + link + code voor de ingelogde gebruiker
app.get('/mobile', async (req, reply) => {
  const u = currentUser(req); if (!u) return reply.redirect('/login?next=/mobile');
  if (!d2a) return reply.type('text/html').send(layout('Mobile app', u, '<div class="card">desk2app is not configured (DESK2APP_API_KEY missing).</div>'));
  const link = await d2a.pairing.create({ userId: u.id, displayName: u.name });
  const qr = await QRCode.toString(link.url, { type: 'svg', margin: 1 });
  return reply.type('text/html').send(layout('Mobile app', u, `<div class="card" style="text-align:center"><h2>Use this CRM on your phone</h2>
    <p class="muted">Get notifications for new leads and approve AI actions with Face ID.</p>
    <p><a class="btn" href="${esc(link.url)}">Connect this phone</a></p><div class="qr">${qr}</div>
    <p>Or enter this code in the desk2app app: <span class="code">${esc(link.code)}</span></p><p class="muted">Valid for 10 minutes.</p></div>`));
});

app.get('/health', async () => ({ ok: true }));
await app.listen({ port: PORT, host: process.env.APP_BIND ?? '0.0.0.0' });
console.log(`Demo CRM on http://localhost:${PORT} (desk2app ${d2a ? 'configured' : 'NOT configured'})`);
