// Focused UI regression tests. Supabase persistence is tested separately.
import { chromium } from 'playwright-core';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const root=process.env.CHECK_URL||'http://127.0.0.1:4196';
await fs.mkdir('release-review',{recursive:true});
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{for(const width of [1440,390]){const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage();let checks=0,documents=0;
await c.route('**/api/preview',async r=>{checks++;await new Promise(resolve=>setTimeout(resolve,150));await r.fulfill({json:{complete:true,validForMs:60000}})});
p.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame())documents++});
await p.goto(root);await p.locator('.concept-network').waitFor();if(await p.locator('.fullscreen-panel').count())await p.getByRole('button',{name:'Not Now',exact:true}).click();
await p.evaluate(()=>{window.__header=document.querySelector('.site-header');window.__flashes=0;new MutationObserver(()=>{if(document.querySelector('.preview-access'))window.__flashes++}).observe(document.body,{subtree:true,childList:true})});
const before=checks,docs=documents;
const nav=async name=>{if(width===390)await p.getByRole('button',{name:'Open navigation'}).click();await p.locator('#primary-navigation').getByRole('link',{name,exact:true}).click()};
for(let i=0;i<4;i++){
await p.getByRole('link',{name:'Explore the Map',exact:false}).click();await p.locator('.roadmap-title-block').waitFor();
await p.locator('#roadmap-node-mathematics').click();await p.locator('#inspector-title').waitFor();
await p.locator('.connects-next').click();await p.waitForURL('**/roadmap?concept=data-representation');
await p.locator('.inspector-close').click();await nav('Home');await p.locator('.concept-network').waitFor();
await p.locator('.node-optimization').click();await p.locator('#inspector-title').waitFor();await p.locator('.inspector-close').click();
await nav('Learn (Coming Soon)');await p.getByRole('heading',{name:'Your learning journey begins soon.'}).waitFor();
await nav('Home');await p.locator('.concept-network').waitFor();
}
await p.getByRole('link',{name:'Explore the Map',exact:false}).click();await p.locator('.roadmap-title-block').waitFor();
assert.equal(checks-before,0);assert.equal(documents-docs,0);assert.equal(await p.evaluate(()=>window.__flashes),0);assert.equal(await p.evaluate(()=>window.__header===document.querySelector('.site-header')),true);
await p.waitForTimeout(250); // Let the existing mobile menu close animation settle for evidence.
await p.screenshot({path:`release-review/verification-after-${width}.png`,fullPage:true});
console.log(JSON.stringify({width,navigationCycles:4,extraSessionRequests:checks-before,extraDocumentRequests:documents-docs,verificationFlashes:0,headerPreserved:true}));
await p.reload();await p.locator('.roadmap-title-block').waitFor();assert.equal(checks,before+1);await c.close();}
// A real lifetime is supplied by the API. At expiry, revalidate without route dependence.
for(const failure of [false,true]){const c=await b.newContext(),p=await c.newPage();let checks=0;
await c.route('**/api/preview',async r=>{checks++;await r.fulfill(checks===1?{json:{complete:true,validForMs:800}}:failure?{status:503,json:{error:'Unavailable'}}:{json:{complete:false}})});
await p.goto(root);await p.locator('.concept-network').waitFor();if(failure)await p.getByRole('alert').waitFor();else await p.getByRole('heading',{name:'Welcome to Simply AI'}).waitFor();assert.equal(checks,2);await c.close();}
const c=await b.newContext(),p=await c.newPage();let checks=0,documents=0;await c.route('**/api/preview',r=>{checks++;return r.fulfill({json:{complete:false}})});p.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame())documents++});await p.goto(root);await p.getByRole('heading',{name:'Welcome to Simply AI'}).waitFor();await p.getByRole('link',{name:'Privacy notice'}).click();await p.getByRole('link',{name:'Return to Simply AI'}).click();await p.getByRole('heading',{name:'Welcome to Simply AI'}).waitFor();assert.equal(checks,1);assert.equal(documents,1);await c.close();
console.log('PASS: refresh checks once; expired/invalid sessions and expiry-time outage fail closed; privacy links do not reload or reverify.');
}finally{await b.close();}
