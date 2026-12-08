import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { verifyWebhook, Desk2App, Desk2AppError } from './index.ts';

const secret = 'whsec_test';
const sign = (body: string, t: number) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

describe('verifyWebhook', () => {
  const body = JSON.stringify({ id: 'evt_1', type: 'approval.decided', createdAt: 'x', data: { decision: 'approve' } });
  const t = Math.floor(Date.now() / 1000);

  it('accepts a valid signature', async () => {
    const evt = await verifyWebhook(body, sign(body, t), secret);
    expect(evt.data.decision).toBe('approve');
  });
  it('rejects a tampered body', async () => {
    await expect(verifyWebhook(body.replace('approve', 'reject'), sign(body, t), secret)).rejects.toThrow('Invalid signature');
  });
  it('rejects replays outside tolerance', async () => {
    await expect(verifyWebhook(body, sign(body, t - 3600), secret)).rejects.toThrow('tolerance');
  });
  it('rejects missing header', async () => {
    await expect(verifyWebhook(body, undefined, secret)).rejects.toBeInstanceOf(Desk2AppError);
  });
});

describe('Desk2App client', () => {
  it('requires an api key', () => {
    const old = process.env.DESK2APP_API_KEY; delete process.env.DESK2APP_API_KEY;
    expect(() => new Desk2App()).toThrow('missing apiKey');
    if (old) process.env.DESK2APP_API_KEY = old;
  });
  it('maps API errors to Desk2AppError', async () => {
    const fake = (async () => new Response(JSON.stringify({ error: { code: 'plan_limit_reached', message: 'Limit' } }), { status: 429 })) as typeof fetch;
    const c = new Desk2App({ apiKey: 'k', baseUrl: 'http://x', fetch: fake });
    await expect(c.notifications.send({ userId: 'u', title: 't' })).rejects.toMatchObject({ status: 429, code: 'plan_limit_reached' });
  });
});
