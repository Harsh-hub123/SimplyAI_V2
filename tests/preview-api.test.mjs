import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/preview.mjs';

test('validation, cookies, expired sessions and backend failure handling', async () => {
  process.env.SUPABASE_URL = 'https://database.example.test';
  process.env.SUPABASE_SECRET_KEY = 'server-only-test-secret';
  process.env.VERCEL = '1';
  let calls = [], data = true, fail = false;
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (fail) throw new Error('network failure');
    return new Response(JSON.stringify(data));
  };
  const request = async (overrides = {}) => {
    const headers = {};
    const res = { setHeader: (k,v) => { headers[k] = v; }, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await handler({ method: 'POST', headers: { host: 'preview.example.test', origin: 'https://preview.example.test', 'content-type': 'application/json', 'x-vercel-forwarded-for': '192.0.2.10' }, body: { email: ' Visitor@Example.test ', role: 'student' }, ...overrides }, res);
    return { ...res, headers };
  };
  try {
    let result = await request();
    assert.equal(result.code, 200);
    const params = JSON.parse(calls[0].options.body);
    assert.equal(params.p_email, 'visitor@example.test');
    assert.match(params.p_bucket_hash, /^[a-f0-9]{64}$/);
    assert.match(params.p_token_hash, /^[a-f0-9]{64}$/);
    assert.match(result.headers['Set-Cookie'], /__Host-simply-preview=.*HttpOnly; SameSite=Lax; Max-Age=2592000; Secure/);
    const cookie = result.headers['Set-Cookie'].split(';')[0];
    data = [{ expires_at: new Date(Date.now() + 60000).toISOString() }];
    result = await request({ method: 'GET', headers: { host: 'preview.example.test', cookie } });
    assert.equal(result.body.complete, true);
    assert.ok(result.body.validForMs > 0 && result.body.validForMs <= 60000);
    data = [];
    result = await request({ method: 'GET', headers: { host: 'preview.example.test', cookie } });
    assert.equal(result.body.complete, false);
    result = await request({ method: 'GET', headers: { host: 'preview.example.test', cookie: '__Host-simply-preview=invalid' } });
    assert.equal(result.body.complete, false);
    const count = calls.length;
    assert.equal((await request({ body: { email: 'bad', role: 'student' } })).code, 400);
    assert.equal((await request({ body: { email: 'valid@example.test', role: '' } })).code, 400);
    assert.equal((await request({ headers: { host: 'preview.example.test', origin: 'https://evil.example.test' } })).code, 403);
    assert.equal((await request({ body: '{bad json' })).code, 400);
    assert.equal(calls.length, count);
    data = false;
    result = await request(); assert.equal(result.code, 429); assert.ok(!result.headers['Set-Cookie']);
    fail = true;
    result = await request(); assert.equal(result.code, 503); assert.ok(!result.headers['Set-Cookie']);
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal((await request()).code, 503);
  } finally { globalThis.fetch = original; }
});
