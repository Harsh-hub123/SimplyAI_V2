// Opt-in integration test: real Supabase calls; only browser hosting is local.
// Run with node --env-file=.env.server.local tests/preview-real-e2e.mjs
import assert from 'node:assert/strict';
import { randomUUID, createHash, createHmac } from 'node:crypto';
import fs from 'node:fs/promises';
import { chromium } from 'playwright-core';
import handler from '../api/preview.mjs';

const secret = process.env.SUPABASE_SECRET_KEY, url = process.env.SUPABASE_URL;
assert.ok(secret && secret !== '[SENSITIVE]' && url, 'Usable local credentials required');
process.env.VERCEL = '1';
const id = randomUUID(), email = `qa-e2e-${id}@example.invalid`;
const address = `synthetic-e2e-${id}`;
const bucket = createHmac('sha256', secret).update(address).digest('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const results = [];
const pass = label => { results.push({ check: label, status: 'PASS' }); console.log('PASS:', label); };
async function db(path, method = 'GET', body) {
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers: { apikey: secret, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
  if (!r.ok) { const info = await r.json().catch(() => ({})); throw new Error(`Supabase HTTP ${r.status}, code ${info.code || 'unknown'}`); }
  const text = await r.text(); return text ? JSON.parse(text) : null;
}
async function api(method, body, cookie = '', override = {}) {
  const headers = {}; let status, result;
  await handler({ method, headers: { host: 'preview.integration.test', origin: 'https://preview.integration.test', 'content-type': 'application/json', 'x-vercel-forwarded-for': address, cookie, ...override }, body }, {
    setHeader(k,v) { headers[k.toLowerCase()] = v; }, status(s) { status = s; return this; }, json(value) { result = value; },
  });
  assert.ok(!JSON.stringify({ headers, result }).includes(secret), 'Secret in API response');
  return { status, headers, result };
}
let browser, context, testVisitorId, sessionRequests = 0;
try {
  await db('preview_visitors?select=id&limit=0');
  await db('preview_sessions?select=token_hash&limit=0');
  pass('Real Supabase connectivity and table access');
  // Access without an API key must be denied by the gateway. RLS verified separately in SQL.
  const anon = await fetch(`${url}/rest/v1/preview_visitors?select=id&limit=0`);
  assert.ok([401,403].includes(anon.status)); pass('Unauthenticated database request denied');
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  context = await browser.newContext();
  await context.route('https://preview.integration.test/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname;
    if (path === '/api/preview') {
      if (req.method() === 'GET') sessionRequests++;
      const h = await req.allHeaders();
      const response = await api(req.method(), req.postData(), h.cookie || '', { origin: h.origin || '' });
      await route.fulfill({ status: response.status, headers: { ...response.headers, 'content-type': 'application/json' }, body: JSON.stringify(response.result) });
    } else {
      const file = path.startsWith('/assets/') || path === '/brand/simply-ai-logo.png' ? 'dist' + path : 'dist/index.html';
      const body = await fs.readFile(file);
      assert.ok(!body.includes(Buffer.from(secret)), 'Secret in served frontend asset');
      await route.fulfill({ body, contentType: file.endsWith('.png') ? 'image/png' : file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html' });
    }
  });
  const page = await context.newPage();
  await page.goto('https://preview.integration.test/roadmap?concept=optimization');
  await page.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor();
  await page.locator('#visitor-email').fill(email);
  await page.getByLabel('Student', { exact: true }).check();
  await page.getByRole('button', { name: 'Explore Simply AI', exact: true }).click();
  await page.locator('#inspector-title').waitFor({ timeout: 30000 });
  pass('Browser registration through actual handler and Supabase preserves destination');
  const visitors = await db(`preview_visitors?email=eq.${encodeURIComponent(email)}&select=id,email,role,consent_version,created_at,updated_at`);
  assert.equal(visitors.length, 1); assert.equal(visitors[0].email, email); assert.equal(visitors[0].role, 'student'); assert.equal(visitors[0].consent_version, 'preview-2026-11-29');
  testVisitorId = visitors[0].id;
  pass('Registration persisted with expected fields');
  const cookies = await context.cookies();
  const cookie = cookies.find(c => c.name === '__Host-simply-preview');
  assert.ok(cookie && cookie.secure && cookie.httpOnly && cookie.sameSite === 'Lax' && cookie.path === '/');
  const cookieHeader = `${cookie.name}=${cookie.value}`;
  const hash = digest(cookie.value);
  const sessions = await db(`preview_sessions?token_hash=eq.${hash}&select=token_hash,expires_at`);
  assert.equal(sessions.length, 1); assert.notEqual(sessions[0].token_hash, cookie.value);
  assert.ok(Date.parse(sessions[0].expires_at) > Date.now());
  assert.ok(!(await page.evaluate(() => document.cookie)).includes(cookie.value));
  pass('Browser accepts Secure HttpOnly SameSite cookie; database stores token hash only');
  await page.reload(); await page.locator('#inspector-title').waitFor();
  pass('Returning browser session verified against actual database');
  const beforeNavigation = sessionRequests;
  await page.goto('https://preview.integration.test/');
  await page.locator('.concept-network').waitFor();
  const afterEntry = sessionRequests;
  for (let i = 0; i < 3; i++) {
    await page.getByRole('link', { name: 'Explore the Map', exact: false }).click();
    await page.locator('#roadmap-node-model').click();
    await page.locator('#inspector-title').waitFor();
    await page.locator('.connects-next').click();
    await page.locator('.inspector-close').click();
    await page.locator('#primary-navigation').getByRole('link', { name: 'Home', exact: true }).click();
    await page.locator('.concept-network').waitFor();
  }
  assert.equal(afterEntry, beforeNavigation + 1);
  assert.equal(sessionRequests, afterEntry);
  pass('Real server-verified session: repeated SPA navigation adds zero session requests');
  const duplicate = await api('POST', { email: ` ${email.toUpperCase()} `, role: 'professional' });
  assert.equal(duplicate.status, 200);
  const again = await db(`preview_visitors?email=eq.${encodeURIComponent(email)}&select=id,role,created_at`);
  assert.equal(again.length, 1); assert.equal(again[0].id, visitors[0].id); assert.equal(again[0].role, 'professional'); assert.equal(again[0].created_at, visitors[0].created_at);
  pass('Duplicate normalized email updates one record without extending creation date');
  for (let attempt = 3; attempt <= 11; attempt++) {
    const response = await api('POST', { email, role: 'student' });
    assert.equal(response.status, attempt <= 10 ? 200 : 429);
    if (attempt === 11) { assert.equal(response.headers['retry-after'], '900'); assert.ok(!response.headers['set-cookie']); }
  }
  const rate = await db(`preview_rate_limits?bucket_hash=eq.${bucket}&select=attempts`);
  assert.equal(rate[0].attempts, 11);
  assert.equal((await db(`preview_sessions?visitor_id=eq.${visitors[0].id}&select=token_hash`)).length, 10);
  pass('Database-backed rate limit: ten successes, eleventh blocked without extra session');
  await db(`preview_rate_limits?bucket_hash=eq.${bucket}`, 'PATCH', { expires_at: new Date(Date.now()-10000).toISOString() });
  assert.equal((await api('POST', { email, role: 'explorer' })).status, 200);
  assert.equal((await db(`preview_rate_limits?bucket_hash=eq.${bucket}&select=attempts`))[0].attempts, 1);
  pass('Expired rate window resets in the database and permits registration again');
  await db(`preview_sessions?token_hash=eq.${hash}`, 'PATCH', { expires_at: new Date(Date.now()+2500).toISOString() });
  await page.reload(); await page.locator('.concept-network').waitFor();
  await page.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor({ timeout: 15000 });
  pass('Real server session deadline triggers revalidation and rejects expiry in an open tab');
  assert.equal((await api('GET', undefined, cookieHeader)).result.complete, false);
  await page.reload(); await page.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor();
  pass('Expired session rejected by API and browser gate');
  assert.equal((await api('GET', undefined, '__Host-simply-preview=' + 'a'.repeat(64))).result.complete, false);
  assert.equal((await api('POST', { email: 'bad', role: 'student' })).status, 400);
  assert.equal((await api('POST', { email, role: 'student' }, '', { origin: 'https://untrusted.invalid' })).status, 403);
  pass('Forged cookie, invalid input and cross-origin submission rejected');
  // Intentionally invalid credential affects this process only; never change Vercel config.
  process.env.SUPABASE_SECRET_KEY = 'invalid-credential-for-failure-test';
  try { const failure = await api('POST', { email, role: 'student' }); assert.equal(failure.status, 503); assert.ok(!failure.headers['set-cookie']); }
  finally { process.env.SUPABASE_SECRET_KEY = secret; }
  pass('Real Supabase credential rejection handled as generic 503 without cookie');
  for (const name of await fs.readdir('dist/assets')) {
    const body = await fs.readFile('dist/assets/' + name);
    assert.ok(!body.includes(Buffer.from(secret)) && !body.includes(Buffer.from('SUPABASE_SECRET_KEY')));
  }
  pass('Actual secret value and server variable absent from frontend assets');
} catch (error) {
  console.log('FAIL:', String(error.message).replaceAll(secret, '[REDACTED]'));
  results.push({ check: 'Integration execution', status: 'FAIL', error: String(error.message).replaceAll(secret, '[REDACTED]') });
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  try {
    await db(`preview_visitors?email=eq.${encodeURIComponent(email)}`, 'DELETE');
    await db(`preview_rate_limits?bucket_hash=eq.${bucket}`, 'DELETE');
    assert.equal((await db(`preview_visitors?email=eq.${encodeURIComponent(email)}&select=id`)).length, 0);
    assert.equal((await db(`preview_rate_limits?bucket_hash=eq.${bucket}&select=bucket_hash`)).length, 0);
    if (testVisitorId) assert.equal((await db(`preview_sessions?visitor_id=eq.${testVisitorId}&select=token_hash`)).length, 0);
    pass('Synthetic visitor and its cascading sessions, plus exact rate bucket, removed');
  } catch (error) { console.log('CLEANUP FAILED:', String(error.message).replaceAll(secret, '[REDACTED]')); process.exitCode = 1; }
  await fs.mkdir('onboarding-review', { recursive: true });
  await fs.writeFile('onboarding-review/real-e2e-results.json', JSON.stringify({ run: id, results }, null, 2));
}
