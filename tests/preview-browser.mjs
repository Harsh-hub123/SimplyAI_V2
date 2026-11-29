// Browser API responses are mocked. This does not verify Supabase persistence.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root = process.env.CHECK_URL || 'http://127.0.0.1:4195';
await fs.mkdir('onboarding-review', { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext();
let complete = false, fail = false, submissions = 0;
await context.route('**/api/preview', async route => {
  if (route.request().method() === 'POST') {
    submissions++;
    if (!fail) complete = true;
    await route.fulfill({ status: fail ? 503 : 200, json: fail ? { error: 'We could not save your information. Please try again.' } : { complete: true, validForMs: 2_592_000_000 } });
  } else await route.fulfill({ json: { complete, validForMs: 2_592_000_000, contact: 'harshvmishra123@gmail.com' } });
});
const page = await context.newPage();
const errors = []; page.on('pageerror', error => errors.push(error.message));
try {
  for (const width of [320,360,390,454,768,1366,1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await page.goto(root + '/roadmap?concept=optimization');
    await page.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor();
    assert.equal(await page.locator('#visitor-email').inputValue(), '');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: `onboarding-review/welcome-${width}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: 'Explore Simply AI', exact: true }).click();
  assert.equal(submissions, 0);
  await page.locator('#visitor-email').fill('bad');
  await page.getByLabel('Student', { exact: true }).check();
  await page.getByRole('button', { name: 'Explore Simply AI', exact: true }).click();
  assert.equal(submissions, 0);
  await page.locator('#visitor-email').fill('qa@example.test');
  fail = true;
  await page.getByRole('button', { name: 'Explore Simply AI', exact: true }).click();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('.roadmap-page').count(), 0);
  fail = false;
  await page.getByRole('button', { name: 'Explore Simply AI', exact: true }).click();
  await page.locator('#inspector-title').waitFor();
  assert.ok(page.url().includes('concept=optimization'));
  await page.reload(); await page.locator('#inspector-title').waitFor();
  await page.goto(root + '/'); await page.locator('.fullscreen-panel').waitFor();
  for (const width of [390,1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.screenshot({ path: `onboarding-review/fullscreen-${width}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: 'Not Now', exact: true }).click();
  await page.reload(); await page.locator('.concept-network').waitFor();
  assert.equal(await page.locator('.fullscreen-panel').count(), 0);
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.fullscreenElement));
  await page.getByRole('button', { name: 'Exit full screen', exact: true }).click();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.evaluate(() => { document.documentElement.requestFullscreen = () => Promise.reject(new Error('Denied')); });
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  await page.getByRole('status').waitFor();
  await page.getByRole('button', { name: 'Not Now', exact: true }).click();
  assert.equal(await page.locator('.fullscreen-panel').count(), 0);
  for (const slug of ['data-representation','model','loss','gradient','optimization']) {
    await page.goto(root); await page.locator('.node-' + slug).click();
    await page.locator('#inspector-title').waitFor(); assert.ok(page.url().includes('concept=' + slug));
  }
  for (const route of ['/learn','/learn?topic=mathematics&step=1','/learn?exercise=delivery-time&stage=4']) {
    await page.goto(root + route); await page.getByRole('heading', { name: 'Your learning journey begins soon.' }).waitFor();
  }
  complete = false;
  await page.reload(); await page.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor();
  await page.goto(root + '/privacy'); await page.getByRole('heading', { name: 'Preview privacy notice' }).waitFor();
  assert.ok((await page.locator('main').innerText()).includes('harshvmishra123@gmail.com'));
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes('qa@example.test'));
  assert.deepEqual(errors, []);
  const unsupported = await browser.newContext();
  await unsupported.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { get: () => false }));
  await unsupported.route('**/api/preview', route => route.fulfill({ json: { complete: true, validForMs: 2_592_000_000 } }));
  const mobile = await unsupported.newPage();
  await mobile.goto(root); await mobile.locator('.concept-network').waitFor();
  assert.equal(await mobile.locator('.fullscreen-panel,.fullscreen-toggle').count(), 0);
  await unsupported.close();
  console.log('MOCKED browser checks PASS: seven viewports, validation, failure/retry, return route, refresh, fullscreen enter/exit, all cards, Learn restrictions, invalid session and privacy.');
} finally { await browser.close(); }
