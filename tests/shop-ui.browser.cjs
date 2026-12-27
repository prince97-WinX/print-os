/* Isolated browser regression: synthetic jobs and a mocked Google adapter; never touches live data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..');
const shopPage=process.env.SHOP_TEST_PAGE||'print-image-account.html',isChokdee=shopPage==='chokdee-print.html',columns=isChokdee?18:23;
const output=process.env.SHOP_TEST_OUTPUT||path.resolve(root,'../../outputs/shop-ui');
const fixture=[
 {id:'fixture-a',date:'2026-10-26',name:'ไวนิลทดสอบหน้าร้าน',customerName:'ลูกค้าทดสอบ A',customerType:'ลูกค้าประจำ',category:'ไวนิล',width:1,length:1,quantity:1,area:1,saleRate:100,costRate:21,materialCost:18,inkCost:2,electricityCost:.5,maintenanceCost:.5,saleTotal:100,costTotal:21,profit:79,paidAmount:20,paymentMethod:'เงินสด',paymentStatus:'ค้างจ่าย',paymentHistory:[{date:'2026-10-26T01:00:00Z',amount:20,method:'เงินสด',note:'ข้อมูลทดสอบ'}],paymentMethodNote:'หมายเหตุเดิม',reference:'TEST-A',paymentSlipUrl:'https://drive.google.com/file/d/test-slip-file/view',jobImage:{name:'test.png',type:'image/png',bytes:100,width:1,height:1,fileId:'test-image-file',url:'https://drive.google.com/file/d/test-image-file/view',uploadKey:'test-upload-a',pending:false},createdAt:'2026-10-26T01:00:00Z'},
 {id:'fixture-b',date:'2026-10-26',name:'งานทดสอบที่ชำระครบ',customerName:'ลูกค้าทดสอบ B',customerType:'ลูกค้าทั่วไป',category:'สติ๊กเกอร์',width:1,length:1,quantity:2,area:2,saleRate:100,costRate:21,materialCost:18,inkCost:2,electricityCost:.5,maintenanceCost:.5,saleTotal:200,costTotal:42,profit:158,paidAmount:200,paymentMethod:'โอนธนาคาร',paymentStatus:'จ่ายแล้ว',createdAt:'2026-10-26T02:00:00Z'}
];
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const mock=`var AccountsCloud=(()=>{let rows=${JSON.stringify(fixture)},saves=[],calls=[];window.__shopFixture={saves,calls,get rows(){return rows}};return {workspace:async(op,data={})=>{calls.push({op,sheetName:data.sheetName});if(op==='session')return {ok:true};if(op==='jobList')return {ok:true,records:structuredClone(rows)};if(op==='jobImage')return {ok:true,dataUrl:${JSON.stringify(png)}};if(op==='jobSave'){saves.push(structuredClone(data));const i=rows.findIndex(r=>r.id===data.id);if(i<0)rows.push(structuredClone(data));else rows[i]=structuredClone(data);return {ok:true};}if(op==='paymentChannelsGet')return {ok:true,accounts:[],channels:[],updatedAt:''};if(op==='jobDelete'){rows=rows.filter(r=>r.id!==data.id);return {ok:true}}return {ok:true,records:[]};},loginGoogle:async()=>({ok:true}),mode:()=>'device',label:()=>'อุปกรณ์ทดสอบ',hasDevice:()=>true,isReady:()=>true};})();`;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.ttf':'font/ttf'};
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const server=http.createServer((req,res)=>{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}try{res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:process.env.SHOP_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const context=await browser.newContext({viewport:{width:1600,height:1000},timezoneId:'Asia/Bangkok'});context.setDefaultTimeout(12000);
  await context.route('**/accounts-cloud.js*',route=>route.fulfill({contentType:'text/javascript',body:mock}));
  await context.route('https://**',route=>route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>{errors.push(error.message);console.log('Browser error: '+error.stack);});
  page.on('console',message=>{if(message.type()==='error')console.log('Console: '+message.text());});
  const url=`http://127.0.0.1:${server.address().port}/${shopPage}`;
  await page.goto(url);console.log('Loaded isolated shop fixture');await page.screenshot({path:path.join(output,'initial.png'),fullPage:true});await page.waitForSelector('body.shop-ui');await page.waitForFunction(()=>document.querySelectorAll('#jobRows tr').length===0 && !document.querySelector('[aria-labelledby="workspace-access-heading"]').open);
  await page.locator('#filterDate').fill('2026-10-26');await page.locator('#filterDate').dispatchEvent('change');
  await page.waitForFunction(()=>document.querySelectorAll('#shopCompactRows tr').length===2);
  assert.match(await page.locator('#sumSale').innerText(),/300/);assert.match(await page.locator('#sumUnpaid').innerText(),/80/);assert.match(await page.locator('#sumProfit').innerText(),/237/);
  assert.equal(await page.locator('#jobForm').count(),1);assert.equal(await page.locator('#shopEditor').isVisible(),false);
  if(isChokdee)assert.match(await page.locator('.shop-logo').innerText(),/โชคดีการพิมพ์/);
  else assert.equal(await page.locator('.shop-logo img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  await page.locator('[data-shop-row="fixture-a"] .shop-record-link').click();
  assert.match(await page.locator('#shopDetails').innerText(),/ไวนิลทดสอบหน้าร้าน/);
  await page.locator('[data-shop-row="fixture-a"] [data-shop-select]').check();
  assert.equal(await page.locator('#selectionBar').isVisible(),true);assert.match(await page.locator('#selectionCount').innerText(),/1/);
  await page.locator('#clearSelectedPayments').click();assert.equal(await page.locator('[data-shop-row="fixture-a"] [data-shop-select]').isChecked(),false);
  await page.locator('#shopSelectAll').check();assert.match(await page.locator('#selectionCount').innerText(),/2/);await page.locator('#clearSelectedPayments').click();
  await page.locator('#shopTableToggle').click();assert.equal(await page.locator('.shop-legacy-table').isVisible(),true);assert.equal(await page.locator('#jobRows tr').first().locator('td').count(),columns);await page.locator('#shopTableToggle').click();
  // Opens the ORIGINAL image viewer and reads only the stubbed private image response.
  await page.locator('#shopDetails [data-job-image]').click();await page.locator('.job-image-preview img').waitFor();
  await page.waitForFunction(()=>document.querySelector('.job-image-preview img').complete);await page.locator('.job-image-preview').getByRole('button',{name:'ปิดรูปงาน'}).click();
  // Editing retains old slip, job-image and payment metadata; only the name is changed.
  await page.locator('[data-shop-row="fixture-a"] [data-shop-edit]').click();assert.equal(await page.locator('#shopEditor').isVisible(),true);
  await page.locator('#jobName').fill('ชื่อแก้ไขในการทดสอบ');await page.locator('#saveJob').click();
  await page.waitForFunction(()=>window.__shopFixture.saves.length===1);await page.waitForFunction(()=>!document.getElementById('shopEditor').open);
  const edited=await page.evaluate(()=>window.__shopFixture.saves[0]);assert.equal(edited.id,'fixture-a');assert.equal(edited.name,'ชื่อแก้ไขในการทดสอบ');assert.equal(edited.paymentSlipUrl,fixture[0].paymentSlipUrl);assert.equal(edited.jobImage.fileId,fixture[0].jobImage.fileId);assert.deepEqual(edited.paymentHistory,fixture[0].paymentHistory);assert.equal(edited.paymentMethodNote,'หมายเหตุเดิม');
  for(const key of ['width','length','quantity','area','saleRate','costRate','materialCost','inkCost','electricityCost','maintenanceCost','saleTotal','costTotal','profit','paidAmount'])assert.equal(edited[key],fixture[0][key],'name-only edit preserves '+key);
  // A dismissed draft remains intact and can be reopened; no extra save occurs.
  await page.locator('#shopNewJob').click();await page.locator('#jobName').fill('ฉบับร่างทดสอบ');await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.getElementById('shopEditor').open);await page.locator('#shopNewJob').click();assert.equal(await page.locator('#jobName').inputValue(),'ฉบับร่างทดสอบ');await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.getElementById('shopEditor').open);
  // Filters drive both table and detail panel; empty selection cannot expose a stale record.
  await page.locator('#searchInput').fill('ไม่มีชื่อนี้ในข้อมูล');await page.waitForFunction(()=>!document.querySelectorAll('#shopCompactRows tr').length);assert.match(await page.locator('#shopDetails').innerText(),/พร้อมดูรายละเอียด/);await page.locator('#searchInput').fill('');
  for(const [width,height] of [[1600,1000],[1280,900],[768,1024],[390,844],[320,844]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(360);
   const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(overflow.scroll<=width+1,`page overflow at ${width}: ${overflow.scroll}`);
   await page.screenshot({path:path.join(output,`shop-${width}.png`),fullPage:true});
   if(width===390){await page.locator('.shop-menu-button').click();assert.equal(await page.locator('main.app').evaluate(el=>el.inert),true);await page.keyboard.press('Escape');assert.equal(await page.locator('main.app').evaluate(el=>el.inert),false);await page.locator('#shopNewJob').click();await page.waitForTimeout(360);const rect=await page.locator('#shopEditor').boundingBox();assert.ok(rect.x>=0&&rect.width<=width);await page.screenshot({path:path.join(output,'shop-mobile-editor.png'),fullPage:true});await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.getElementById('shopEditor').open);}
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#shopNewJob').click();assert.equal(await page.locator('#shopEditor').evaluate(el=>getComputedStyle(el).animationName),'none');await page.keyboard.press('Escape');
  await page.emulateMedia({media:'print'});assert.equal(await page.locator('.shop-legacy-table').isVisible(),true);assert.equal(await page.locator('.shop-sidebar').isVisible(),false);await page.emulateMedia({media:'screen'});
  assert.deepEqual(errors,[],'no browser exceptions');
  const calls=await page.evaluate(()=>window.__shopFixture.calls.filter(c=>['jobList','jobSave','jobImage'].includes(c.op)));assert.ok(calls.length>=3);for(const call of calls)assert.equal(call.sheetName,isChokdee?'Chokdee':'','correct shop data isolation');
  if(!isChokdee){await page.goto(url+'?view=veyron');await page.waitForSelector('#veyronMobile:not([hidden])');assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('shop-ui')),false);}
  console.log('PASS: private mock auth; original form/actions; exact totals; detail filtering; select/all/clear; full original-column view; image modal; edit metadata preservation; drawer draft and reduced motion; print table; 5 screen widths; VEYRON preserved; no live data touched.');
  console.log('Screenshots: '+output);
 }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
