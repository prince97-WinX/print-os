/* Storefront: static local server, blocked remote requests, isolated clipboard stub. No live orders. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),output=path.resolve(root,'../../outputs/storefront');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf'};
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const requests=[];const server=http.createServer((req,res)=>{requests.push({method:req.method,url:req.url});const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}try{res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const ctx=await browser.newContext({viewport:{width:1600,height:1100}});await ctx.route('https://**',r=>r.abort());
  await ctx.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.__clipboardFailure)throw Error('denied');window.__briefCopied=text;}}}));
  const page=await ctx.newPage(),errors=[],badResponses=[];page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)badResponses.push(r.url());});
  await page.goto(`http://127.0.0.1:${server.address().port}/storefront.html`);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(950);
  assert.match(await page.title(),/ปริ้นอิมเมจ/);assert.equal(await page.locator('.service-card').count(),6);assert.equal(await page.locator('.work-card').count(),3);
  for(const a of await page.locator('a[href^="tel:"]').all())assert.equal(await a.getAttribute('href'),'tel:0968957767');
  assert.ok(await page.locator('.brand img').evaluate(el=>el.complete&&el.naturalWidth>0));
  const logoBox=await page.locator('.footer-logo img').boundingBox();assert.ok(logoBox.height<=logoBox.width*.55,'footer logo retains its original aspect ratio');
  await page.screenshot({path:path.join(output,'storefront-desktop-top.png')});
  // Same-page portfolio viewer and focus restoration, without new tabs.
  const first=page.locator('[data-work=poster]');await first.click();assert.equal(await page.locator('#workDialog').isVisible(),true);await page.waitForFunction(()=>document.querySelector('#workDialogContent img')?.naturalWidth>0);await page.screenshot({path:path.join(output,'storefront-portfolio.png')});await page.locator('#closeWork').click();assert.equal(await first.evaluate(el=>el===document.activeElement),true);
  await page.locator('[data-work=sticker]').click();assert.match(await page.locator('#workDialogNote').innerText(),/ไม่ใช่ภาพถ่ายชิ้นงานที่ผลิตจริง/);await page.keyboard.press('Escape');
  // Service selection prepares the brief, and copy is explicitly not submission.
  await page.locator('[data-service="สติ๊กเกอร์และฉลาก"]').click();assert.equal(await page.locator('#briefService').inputValue(),'สติ๊กเกอร์และฉลาก');await page.locator('#briefSize').fill('10 × 15 ซม.');await page.locator('#briefQuantity').fill('50');await page.locator('#briefDate').fill('2027-01-10');await page.locator('#briefNote').fill('มีโลโก้แล้ว ใช้ติดกล่องสินค้า');await page.locator('#copyBrief').click();
  const copied=await page.evaluate(()=>window.__briefCopied);assert.match(copied,/สติ๊กเกอร์และฉลาก/);assert.match(copied,/จำนวน: 50/);assert.match(copied,/10 × 15 ซม./);assert.match(copied,/มีโลโก้แล้ว/);assert.match(await page.locator('#briefStatus').innerText(),/ยังไม่ได้ถูกส่ง/);
  await page.evaluate(()=>window.__clipboardFailure=true);await page.locator('#copyBrief').click();assert.equal(await page.locator('#briefFallback').isVisible(),true);assert.equal(await page.locator('#briefText').inputValue(),copied);assert.equal(await page.locator('#briefNote').inputValue(),'มีโลโก้แล้ว ใช้ติดกล่องสินค้า');
  // FAQ works natively, with keyboard and without an application backend.
  await page.locator('.faq-list summary').first().click();assert.equal(await page.locator('.faq-list details').first().getAttribute('open'),'');
  for(const width of [1600,1280,768,390,320]){
   await page.setViewportSize({width,height:1000});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no page overflow at '+width);await page.screenshot({path:path.join(output,`storefront-${width}-top.png`)});
   if(width===390){await page.locator('#menuToggle').click();assert.equal(await page.locator('#mobileMenu').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#mobileMenu').isVisible(),false);assert.equal(await page.locator('#menuToggle').evaluate(el=>el===document.activeElement),true);await page.locator('#menuToggle').click();await page.locator('#mobileMenu a[href="#services"]').click();assert.equal(await page.locator('#mobileMenu').isVisible(),false);assert.equal(await page.locator('.mobile-call').isVisible(),true);await page.locator('[data-work=brand]').click();const r=await page.locator('#workDialog').boundingBox();assert.ok(r.x>=0&&r.width<=width);await page.keyboard.press('Escape');await page.locator('#briefSize').scrollIntoViewIfNeeded();assert.equal(await page.locator('#briefSize').evaluate(el=>getComputedStyle(el).fontSize),'16px');}
  }
  // Capture all sections after revealing them as a reader scrolls down the page.
  for(const width of [1600,390]){await page.setViewportSize({width,height:1000});const height=await page.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<height;y+=650){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(90);}await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(650);await page.screenshot({path:path.join(output,`storefront-${width}-full.png`),fullPage:true});}
  await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.evaluate(()=>document.fonts.ready);assert.equal(await page.locator('.hero-copy').evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await page.locator('.service-card').first().evaluate(el=>getComputedStyle(el).opacity),'1');
  // All local navigation targets exist, and in-page destinations resolve.
  const hrefs=await page.locator('a[href]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));for(const href of hrefs){if(href.startsWith('#'))assert.equal(await page.locator(href).count(),1,href);else if(!href.startsWith('tel:'))assert.ok(fs.existsSync(path.join(root,href)),href);}
  assert.ok(requests.every(r=>r.method==='GET'),'no server mutation or order submission');assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);console.log('PASS: confirmed phone links; 6 service routes; real local images; portfolio modal/focus; clearly labelled samples; service-to-brief selection; copy and clipboard fallback preserve input; FAQ; 5 screen widths; mobile menu/call/form/modal; reduced motion; local links; no live messages or orders.');console.log(output);
 }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
