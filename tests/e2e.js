const {chromium}=require('playwright');
const pages=['index','about','services','gallery','shop','blog','contact','admin','404','shipping-policy','refund-policy','cancellation-policy','terms-of-service','privacy-policy','legal-notices'];
(async()=>{const b=await chromium.launch();let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
for(const vp of [{width:1280,height:800},{width:390,height:844}]){
 const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|supabase|fonts\.g/.test(m.text()))errs.push(m.text())});
 for(const n of pages){errs.length=0;await p.goto(`http://localhost:8765/${n}.html`,{waitUntil:'load'});await p.waitForTimeout(900);
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(500);
  const r=await p.evaluate(()=>({ov:document.documentElement.scrollWidth>innerWidth+1,broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&!i.hasAttribute('data-hide-on-error')&&!/^data:/.test(i.src)).map(i=>i.src.split('/').slice(-2).join('/')),card:/visa|mastercard/i.test(document.querySelector('footer')?.innerHTML||'')}));
  ok(!r.ov,`${vp.width} ${n} overflow`);ok(!r.broken.length,`${vp.width} ${n} broken imgs ${r.broken}`);ok(!r.card,`${n} card logos in footer`);ok(!errs.length,`${vp.width} ${n} errors ${errs}`);}
 // search
 await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(500);await p.click('#search-btn');await p.fill('.search-modal input','ver');await p.waitForTimeout(500);
 ok(await p.locator('.search-modal a').count()>0,'search has results');await p.keyboard.press('Escape');
 // order flow (local fallback), card gone, e-wallet picker
 await p.goto('http://localhost:8765/product.html?code=F1-10&v=framed&s=a3');await p.waitForTimeout(900);
 ok(await p.locator('text=Credit card').count()===0,'no credit card option');
 await p.click('#pdp-next');await p.waitForTimeout(300);
 ok(await p.locator('#o-wallet').isVisible(),'wallet picker visible');
 await p.fill('#o-name','E2E Test');await p.fill('#o-email','e2e@example.com');await p.selectOption('#o-wallet','Maya');
 const total=await p.locator('#order-summary').innerText();ok(/Maya|₱/.test(total+await p.locator('#pay-info').innerText()),'summary/pay info');
 // bad email blocked
 await p.fill('#o-email','nope');await p.click('button[type=submit]');await p.waitForTimeout(300);ok(await p.locator('#order-done').isHidden(),'bad email blocked');
 await ctx.close();}
console.log(fail?`${fail} FAILURES`:'ALL PASSED');await b.close()})()
