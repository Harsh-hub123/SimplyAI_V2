// UI acceptance uses a mocked session API. Real Supabase has its separate E2E test.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = process.env.CHECK_URL || 'http://127.0.0.1:4195';
await fs.mkdir('release-review', { recursive: true });
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await b.newContext(); let complete = false;
await context.route('**/api/preview', route => route.fulfill({ json: { complete, validForMs: 2_592_000_000, contact: 'harshvmishra123@gmail.com' } }));
const p = await context.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
try {
  for (const width of [320,360,390,454,768,1366,1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 }); await p.goto(root);
    await p.getByRole('heading', { name: 'Welcome to Simply AI' }).waitFor();
    assert.equal(await p.locator('.brand-logo').evaluate(e => e.complete && e.naturalWidth > 0), true);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await p.screenshot({ path: `release-review/onboarding-${width}.png`, fullPage: true });
  }
  for (const width of [390,1440]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 900 }); await p.goto(root + '/privacy');
    await p.getByRole('heading', { name: 'Preview privacy notice' }).waitFor();
    const text = await p.locator('main').innerText();
    for (const expected of ['Singapore','12 months','harshvmishra123@gmail.com','marketing']) assert.ok(text.includes(expected));
    await p.screenshot({ path: `release-review/privacy-${width}.png`, fullPage: true });
  }
  complete = true; await p.goto(root); await p.locator('.fullscreen-panel').waitFor();
  await p.screenshot({ path: 'release-review/fullscreen-suggestion.png', fullPage: true });
  await p.getByRole('button', { name: 'Not Now', exact: true }).click();
  for (const width of [320,360,390,454,768,1366,1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 }); await p.goto(root);
    await p.locator('.concept-network').waitFor();
    const geometry = await p.evaluate(() => {
      const header = document.querySelector('.site-header').getBoundingClientRect();
      const img = document.querySelector('.brand-logo'), r = img.getBoundingClientRect();
      return { overflow: document.documentElement.scrollWidth > innerWidth, height: header.height, logoHeight: r.height, loaded: img.complete && img.naturalWidth > 0, brandRight: document.querySelector('.brand').getBoundingClientRect().right };
    });
    assert.equal(geometry.overflow, false); assert.ok(geometry.loaded); assert.ok(geometry.brandRight < width);
    assert.equal(geometry.height, width <= 720 ? 64 : 70);
    assert.equal(geometry.logoHeight, width <= 720 ? 28 : 32);
    if (width <= 720) {
      await p.getByRole('button', { name: 'Open navigation' }).click();
      assert.equal(await p.getByRole('button', { name: 'Close navigation' }).getAttribute('aria-expanded'), 'true');
      await p.getByRole('link', { name: 'Learn (Coming Soon)', exact: true }).click();
      await p.getByRole('heading', { name: 'Your learning journey begins soon.' }).waitFor();
      await p.goto(root); await p.locator('.concept-network').waitFor();
    }
    await p.screenshot({ path: `release-review/home-${width}.png`, fullPage: true });
    console.log(width, 'logo/header/reflow PASS');
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(root + '/roadmap?concept=optimization'); await p.locator('#inspector-title').waitFor();
  await p.screenshot({ path: 'release-review/roadmap-desktop.png', fullPage: true });
  await p.setViewportSize({ width: 390, height: 844 }); await p.goto(root + '/roadmap?concept=optimization'); await p.locator('#inspector-title').waitFor();
  await p.screenshot({ path: 'release-review/roadmap-mobile.png', fullPage: true });
  const favicon = await context.request.get(root + '/brand/simply-ai-logo.png');
  assert.equal(favicon.status(), 200); assert.ok(favicon.headers()['content-type'].includes('image/png'));
  assert.equal(createHash('sha256').update(await favicon.body()).digest('hex'), createHash('sha256').update(await fs.readFile('../Screenshot 2026-11-29 070137.png')).digest('hex'));
  assert.deepEqual(errors, []); console.log('Privacy, fullscreen suggestion, Roadmap and exact logo/favicon asset PASS');
} finally { await b.close(); }
