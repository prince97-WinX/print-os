/* Real notebook UI with isolated Google/OCR stubs. Never reads or writes production data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),output=path.resolve(root,'../../outputs/notebooks-ui');
const slip={id:'fixture-slip',name:'สลิปเดิม.png',size:68,type:'image/png',cloud:true,fileId:'private-fixture'};
const fixture={version:1,revision:'fixture',updatedAt:'2026-12-28T08:00:00Z',books:[
 {id:'book-1',name:'มานา',entries:[{id:'entry-a',date:'2026-12-28',type:'income',name:'รับค่างานพิมพ์',note:'บันทึกเดิม',recipient:'ผู้รับเดิม',amount:180000,slip,createdAt:'2026-12-28T08:00:00Z'},{id:'entry-b',date:'2026-12-27',type:'expense',name:'ซื้อวัสดุ',note:'รายละเอียดเดิม',recipient:'ร้านวัสดุ',amount:45074,createdAt:'2026-12-27T08:00:00Z'}]},
 {id:'book-2',name:'วิน',entries:[{id:'entry-c',date:'2026-11-01',type:'expense',name:'ค่าเดินทาง',note:'',amount:10000}]},
 {id:'book-3',name:'บัญชีร้าน',entries:[{id:'entry-d',date:'2026-12-20',type:'income',name:'ลูกค้าชำระ',note:'',amount:34567}]}
]};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const mock=`var AccountsCloud=(()=>{let data=${JSON.stringify(fixture)},saves=[];window.__notebookFixture={saves,get data(){return data},fail:false};return {load:async()=>structuredClone(data),save:async next=>{if(window.__notebookFixture.fail)throw Error('ทดสอบการเชื่อมต่อขัดข้อง');data=structuredClone(next);saves.push(structuredClone(next));return structuredClone(data);},accept:()=>{},isReady:()=>true,wasConnected:()=>true,mode:()=>'device',label:()=>'อุปกรณ์ทดสอบ',incomeScope:()=>null,slip:async meta=>({...meta,blob:await(await fetch('data:image/png;base64,${png}')).blob()}),listDevices:async()=>({devices:[]})};})();`;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.ttf':'font/ttf'};
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}try{res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const context=await browser.newContext({viewport:{width:1600,height:1000},timezoneId:'Asia/Bangkok'});
  await context.route('**/accounts-cloud.js*',r=>r.fulfill({contentType:'text/javascript',body:mock}));
  await context.route('**/accounts-slip-ocr.js*',r=>r.fulfill({contentType:'text/javascript',body:"var AccountSlipOCR={read:async()=>({amount:5000,candidates:[5000],recipient:'Payment to ShopeeFood',type:'expense',confidence:1})};"}));
  await context.route('https://**',r=>r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});page.setDefaultTimeout(12000);
  await page.goto(`http://127.0.0.1:${server.address().port}/accounts.html`);
  await page.waitForFunction(()=>document.querySelector('#books .book h3')?.textContent==='มานา'&&!document.querySelector('#newEntry').disabled);
  assert.equal(await page.locator('#books .book').count(),3);assert.equal(await page.locator('#entryForm').count(),1);
  assert.equal(await page.locator('#allBalance').innerText(),'1,349.26');assert.equal(await page.locator('#allIncome').innerText(),'฿1,800.00');assert.equal(await page.locator('#allExpense').innerText(),'฿450.74');
  await page.screenshot({path:path.join(output,'notebooks-1600.png'),fullPage:true});
  // Switching books keeps independent totals and entries.
  await page.getByRole('button',{name:'เปิด วิน',exact:true}).click();assert.equal(await page.locator('#allBalance').innerText(),'-100.00');assert.equal(await page.locator('#entries tr').count(),1);
  await page.getByRole('button',{name:'เปิด บัญชีร้าน',exact:true}).click();assert.equal(await page.locator('#allBalance').innerText(),'345.67');
  await page.getByRole('button',{name:'เปิด มานา',exact:true}).click();
  await page.locator('[data-filter=expense]').click();assert.equal(await page.locator('#entries tr').count(),1);assert.equal(await page.locator('#allBalance').innerText(),'1,349.26');await page.locator('[data-filter=all]').click();
  await page.locator('#period').selectOption('month');await page.locator('#month').fill('2026-11');await page.locator('#month').dispatchEvent('change');assert.equal(await page.locator('#entries tr').count(),0);await page.locator('#period').selectOption('all');
  await page.locator('#search').fill('ผู้รับเดิม');assert.equal(await page.locator('#entries tr').count(),1);await page.locator('#search').fill('');
  // Existing private slip opens in the original modal, then name-only edit retains every other value.
  await page.getByRole('button',{name:'ดูสลิป รับค่างานพิมพ์',exact:true}).click();await page.waitForFunction(()=>document.getElementById('slipFullImage').complete&&document.getElementById('slipFullImage').naturalWidth>0);await page.locator('#slipViewer [data-close]').click();
  await page.getByRole('button',{name:'รับค่างานพิมพ์',exact:true}).click();await page.locator('#entryName').fill('รับค่างานแก้ชื่อ');await page.locator('#entryForm [type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#entryDialog').open);
  const edited=await page.evaluate(()=>window.__notebookFixture.data.books[0].entries.find(e=>e.id==='entry-a'));
  assert.deepEqual(edited,{...fixture.books[0].entries[0],name:'รับค่างานแก้ชื่อ'});
  await page.locator('#renameBook').click();await page.locator('#bookName').fill('มานา ทดสอบ');await page.locator('#saveBook').click();await page.waitForFunction(()=>!document.querySelector('#renameDialog').open);assert.equal(await page.locator('#overviewBookName').innerText(),'มานา ทดสอบ');
  // Failed saves retain input and do not change synced data; retry creates exactly one entry.
  await page.locator('#newEntry').click();await page.locator('#entryName').fill('ค่าใช้จ่ายทดสอบ');await page.locator('#entryAmount').fill('50.25');await page.locator('[data-type=expense]').click();await page.locator('#entryRecipient').fill('ร้านทดสอบ');await page.evaluate(()=>window.__notebookFixture.fail=true);await page.locator('#entryForm [type=submit]').click();await page.waitForSelector('#entryError:not(:empty)');assert.equal(await page.locator('#entryName').inputValue(),'ค่าใช้จ่ายทดสอบ');await page.evaluate(()=>window.__notebookFixture.fail=false);await page.locator('#entryForm [type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#entryDialog').open);
  assert.equal(await page.locator('#entries tr').count(),3);assert.equal(await page.locator('#allBalance').innerText(),'1,299.01');
  // Original upload/compression/OCR wiring remains active (OCR result itself is a stub).
  await page.locator('#newEntry').click();await page.locator('#entryName').fill('แนบสลิปทดสอบ');await page.locator('#slipFile').setInputFiles({name:'สลิปทดสอบ.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=600;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,600);x.fillStyle='#123';x.font='24px sans-serif';x.fillText('TEST SLIP 50.00',30,100);return c.toDataURL('image/png').split(',')[1];}),'base64')});await page.waitForFunction(()=>document.querySelector('#entryAmount').value==='50.00'||document.querySelector('#slipError').textContent);assert.equal(await page.locator('#slipError').innerText(),'');assert.equal(await page.locator('#entryRecipient').inputValue(),'Payment to ShopeeFood');await page.screenshot({path:path.join(output,'notebooks-upload.png'),fullPage:true});await page.locator('#entryForm [type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#entryDialog').open);assert.ok(await page.evaluate(()=>window.__notebookFixture.data.books[0].entries.find(e=>e.name==='แนบสลิปทดสอบ').slip.size<=700*1024));
  await page.locator('#newBook').click();await page.locator('#bookName').fill('บัญชีเพิ่มทดสอบ');await page.locator('#saveBook').click();await page.waitForFunction(()=>!document.querySelector('#renameDialog').open);assert.equal(await page.locator('#books .book').count(),4);
  // The original three books and all untouched entries survive both edits and new records.
  const data=await page.evaluate(()=>window.__notebookFixture.data);assert.deepEqual(data.books[1],fixture.books[1]);assert.deepEqual(data.books[2],fixture.books[2]);assert.deepEqual(data.books[0].entries.find(e=>e.id==='entry-b'),fixture.books[0].entries[1]);
  await page.getByRole('button',{name:'เปิด มานา ทดสอบ',exact:true}).click();
  for(const width of [1600,1280,768,390,320]){
   await page.setViewportSize({width,height:1000});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(330);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow at '+width);await page.screenshot({path:path.join(output,`notebooks-${width}.png`),fullPage:true});
   if(width===390){await page.getByRole('button',{name:'เปิด บัญชีร้าน',exact:true}).click();assert.equal(await page.locator('#allBalance').innerText(),'345.67');await page.getByRole('button',{name:'เปิด มานา ทดสอบ',exact:true}).click();assert.equal(await page.locator('#search').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');await page.locator('.shop-menu-button').click();assert.equal(await page.locator('.shell').evaluate(el=>el.inert),true);await page.keyboard.press('Escape');assert.equal(await page.locator('.shell').evaluate(el=>el.inert),false);assert.equal(await page.locator('.shop-menu-button').evaluate(el=>el===document.activeElement),true);await page.locator('#newEntry').click();await page.waitForTimeout(330);assert.equal(await page.locator('#entryName').evaluate(el=>getComputedStyle(el).fontSize),'16px');const rect=await page.locator('#entryDialog').boundingBox();assert.ok(rect.x>=0&&rect.width<=width);await page.screenshot({path:path.join(output,'notebooks-mobile-entry.png'),fullPage:true});await page.keyboard.press('Escape');}
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#newEntry').click();assert.equal(await page.locator('#entryDialog').evaluate(el=>getComputedStyle(el).animationName),'none');await page.keyboard.press('Escape');
  const downloadPromise=page.waitForEvent('download');await page.locator('#exportBackup').click();await downloadPromise;
  assert.deepEqual(errors,[]);console.log('PASS: isolated Google load/save; three independent books and totals; filters; private slip modal; metadata preservation; rename/add book; failed save retry; original compression/OCR wiring; mobile drawer/navigation/focus; 5 viewport widths; reduced motion; backup export. No production data touched.');console.log(output);
 }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
