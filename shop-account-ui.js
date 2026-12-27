/* Shop accounting presentation layer. Existing job, payment, auth and export handlers remain authoritative.
 * Design craft informed by unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
 */
var ShopAccountUI = (() => {
  'use strict';
  let mounted = false, currentRows = [], activeId = null, editor, sidebar, opener, compactBody, details, lastSignature = '', closing = false;
  const chokdee = typeof SHEET_TAB_NAME !== 'undefined' && SHEET_TAB_NAME === 'Chokdee';
  const shopName = chokdee ? 'โชคดีการพิมพ์' : 'ปริ้นอิมเมจ';
  const shopPage = chokdee ? 'chokdee-print.html' : 'print-image-account.html';
  const $ = id => document.getElementById(id);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10H5V10m4 10v-7h6v7"/>',
    shop: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',
    book: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6m-6 4h6m-6 4h4"/>',
    library: '<path d="M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',
    calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2"/>',
    printer: '<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    edit: '<path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15v5Z"/>',
    arrow: '<path d="m9 5 7 7-7 7"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 5"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6"/>',
    settings: '<path d="m10 3-1 3-3 1-3 3 2 2-2 3 3 3 3-1 1 4h4l1-4 3 1 3-3-2-3 2-2-3-3-3-1-1-3z"/><circle cx="12" cy="12" r="3"/>',
    reload: '<path d="M20 7V3l-4 4a8 8 0 1 0 3 10M20 3h-5"/>',
    cloud: '<path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11H6Z"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
  };
  const icon = name => `<svg class="shop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.book}</svg>`;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(label, action, name, className = 'btn secondary') {
    const node = element('button', className);
    node.type = 'button';
    if (name) node.innerHTML = icon(name);
    node.append(document.createTextNode(label));
    node.addEventListener('click', action);
    return node;
  }
  function move(id, parent) { const node = $(id); if (node) parent.append(node); return node; }
  function animate(node, distance = 6, duration = 240) {
    if (!node || reduced() || !node.animate) return;
    node.animate([{opacity: .35, transform: `translateY(${distance}px)`}, {opacity: 1, transform: 'translateY(0)'}], {duration, easing: 'cubic-bezier(.22,1,.36,1)'});
  }
  function mount() {
    if (document.documentElement.classList.contains('veyron-mobile-view')) return;
    const app = document.querySelector('main.app'), form = $('jobForm'), list = document.querySelector('.list-panel');
    if (!app || !form || !list) return;
    const topbar = app.querySelector('.topbar'), oldActions = topbar.querySelector('.actions');
    sidebar = element('aside', 'shop-sidebar');
    sidebar.id = 'shopSidebar'; sidebar.setAttribute('aria-label', 'เมนูหลัก');
    sidebar.innerHTML = chokdee
      ? `<a class="shop-logo shop-chokdee-logo" href="index.html" aria-label="โชคดีการพิมพ์ หน้าหลัก">${icon('printer')}<strong>โชคดีการพิมพ์</strong><span>CHOKDEE PRINTING</span></a>`
      : '<a class="shop-logo" href="index.html" aria-label="ปริ้นอิมเมจ หน้าหลัก"><img src="assets/print-image-logo.jpg" alt="ปริ้นอิมเมจ PRINT IMAGE" width="1774" height="887" fetchpriority="high"></a>';
    const nav = element('nav', 'shop-nav');
    for (const [label, href, name] of [['หน้าหลัก','index.html','home'], ['บัญชีร้าน',shopPage,'shop'], ['สมุดบัญชี','accounts.html','book'], ['คลังความรู้','knowledge.html','library'], ['คำนวณราคา','calculator.html','calculator'], [chokdee ? 'ปริ้นอิมเมจ' : 'โชคดีการพิมพ์',chokdee ? 'print-image-account.html' : 'chokdee-print.html','printer']]) {
      const link = element('a', '', label); link.href = href; link.insertAdjacentHTML('afterbegin', icon(name));
      if (name === 'shop') link.setAttribute('aria-current', 'page');
      nav.append(link);
    }
    sidebar.append(nav);
    const sidebarBottom = element('div', 'shop-sidebar-bottom');
    sidebarBottom.append(button('ตั้งค่า', () => { $('settingsMenu').open = true; closeNav(); $('settingsMenu').querySelector('summary').focus(); }, 'settings', 'shop-settings-link'));
    sidebarBottom.insertAdjacentHTML('beforeend', '<div class="shop-ink-dots" aria-hidden="true"><i></i><i></i><i></i></div>');
    sidebar.append(sidebarBottom);
    sidebar.prepend(button('ปิดเมนู', closeNav, 'close', 'shop-nav-close'));
    document.body.prepend(sidebar);
    const navBackdrop = button('ปิดเมนู', closeNav, null, 'shop-nav-backdrop'); navBackdrop.tabIndex = -1; document.body.append(navBackdrop);
    const masthead = element('div', 'shop-masthead');
    const mobileMenu = button('เปิดเมนู', openNav, 'menu', 'shop-menu-button'); mobileMenu.setAttribute('aria-controls', 'shopSidebar'); mobileMenu.setAttribute('aria-expanded', 'false');
    masthead.append(mobileMenu);
    const wordmark = element('a', 'shop-wordmark'); wordmark.href = 'index.html'; wordmark.innerHTML = `PRINT OS <span>/</span> <strong>${chokdee ? 'CHOKDEE' : 'PRINT IMAGE'}</strong>`; masthead.append(wordmark);
    const utilities = element('div', 'shop-utilities');
    move('paymentChannelsNav', utilities);
    const cloud = element('div', 'shop-cloud'); cloud.innerHTML = icon('cloud'); move('syncStatus', cloud); utilities.append(cloud);
    const settings = move('settingsMenu', utilities);
    const settingsSummary = settings.querySelector('summary'); settingsSummary.innerHTML = icon('settings') + '<span>ตั้งค่า</span>';
    masthead.append(utilities); app.prepend(masthead);
    oldActions.querySelectorAll(':scope > a').forEach(link => link.remove());
    topbar.querySelector('.title h1').textContent = 'บัญชีร้าน';
    topbar.querySelector('.title p').textContent = 'ภาพรวมและรายการงานของ' + shopName;
    topbar.querySelector('.brand-emblem')?.remove();
    const newJob = button('เพิ่มรายการ', () => openEditor(), 'plus', 'btn shop-primary'); newJob.id = 'shopNewJob'; newJob.setAttribute('aria-haspopup', 'dialog');
    oldActions.append(newJob);
    const period = element('section', 'shop-period'); period.setAttribute('aria-label','ช่วงเวลาของรายงาน');
    period.append(list.querySelector('.filters .filter-group'));
    period.append($('filterDate').closest('.filter-group'));
    period.append(button('โหลดล่าสุด', () => $('loadFromSheet').click(), 'reload', 'btn secondary shop-reload'));
    list.prepend(period);
    const overview = element('section', 'shop-overview'); overview.setAttribute('aria-label','ยอดสรุปตามตัวกรอง');
    const mainMetrics = element('div','shop-main-metrics'), secondaryMetrics = element('div', 'shop-secondary-metrics');
    for (const id of ['sumSale','sumProfit','sumPaid','sumUnpaid']) { const metric = $(id).closest('.metric'); metric.classList.add('shop-metric', `shop-metric-${id}`); mainMetrics.append(metric); }
    for (const id of ['sumCount','sumArea','sumCost','sumVinylCost','sumStickerCost']) secondaryMetrics.append($(id).closest('.metric'));
    overview.append(mainMetrics, secondaryMetrics); list.querySelector('.summary').replaceWith(overview);
    const workspace = element('div','shop-workspace'), ledger = element('section','shop-ledger'); ledger.setAttribute('aria-label', 'รายการงาน');
    const ledgerHeader = element('div','shop-ledger-header');
    const ledgerTitle = element('h2', '', 'รายการงาน '), shownCount = element('span', 'shop-shown-count', '(0)'); shownCount.id = 'shopShownCount'; ledgerTitle.append(shownCount); ledgerHeader.append(ledgerTitle);
    const tools = element('div','shop-ledger-tools');
    tools.append($('searchInput').closest('.filter-group'));
    tools.append($('customerDisplayFilter').closest('.filter-group'));
    move('togglePaymentPanel', tools);
    ledgerHeader.append(tools); ledger.append(ledgerHeader);
    list.querySelector('.filters')?.remove(); list.querySelector('.payment-toggle-row')?.remove();
    move('paymentWorkspace', ledger); move('selectionBar', ledger);
    const compact = element('div','shop-compact-wrap');
    compact.innerHTML = '<table class="shop-compact-table"><caption class="shop-sr-only">รายการงานตามช่วงเวลาและตัวกรอง</caption><thead><tr><th class="shop-check"><input type="checkbox" id="shopSelectAll" aria-label="เลือกงานทั้งหมดในตัวกรอง"></th><th>วันที่</th><th>ลูกค้า / งาน</th><th class="number">ยอดขาย</th><th class="number">ค้างเหลือ</th><th>เอกสาร</th><th>จัดการ</th></tr></thead><tbody id="shopCompactRows"></tbody></table>';
    compactBody = compact.querySelector('tbody'); ledger.append(compact);
    move('emptyState', ledger);
    const ledgerFooter = element('div','shop-ledger-footer');
    const viewToggle = button('ตารางรายละเอียด', () => { const open = !list.classList.contains('shop-expanded-table'); list.classList.toggle('shop-expanded-table', open); viewToggle.setAttribute('aria-pressed',String(open)); viewToggle.textContent = open ? 'ตารางแบบย่อ' : 'ตารางรายละเอียด'; }, null, 'btn ghost'); viewToggle.id = 'shopTableToggle'; viewToggle.setAttribute('aria-pressed','false');
    const countLabel = element('span','shop-record-count'); countLabel.id = 'shopRecordCount'; ledgerFooter.append(countLabel,viewToggle); ledger.append(ledgerFooter);
    const legacyTable = list.querySelector('.table-wrap'); legacyTable.classList.add('shop-legacy-table'); ledger.append(legacyTable);
    details = element('aside','shop-details'); details.id = 'shopDetails'; details.setAttribute('aria-label','รายละเอียดงานที่เลือก');
    workspace.append(ledger,details); list.append(workspace);
    // The actual existing form is moved, not copied: its IDs, file input and handlers remain intact.
    editor = element('dialog','shop-editor'); editor.id = 'shopEditor'; editor.setAttribute('aria-labelledby','shopEditorTitle');
    const editorHead = element('header','shop-editor-header'); const title = element('h2','','เพิ่มรายการใหม่'); title.id = 'shopEditorTitle'; title.tabIndex=-1;
    editorHead.append(title,button('ปิด',closeEditor,'close','btn ghost')); editor.append(editorHead,form); document.body.append(editor);
    form.querySelector('.panel-head h2').textContent = 'รายละเอียดรายการ';
    editor.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
    const drawerButtons = editor.querySelectorAll('button'); drawerButtons.forEach(node => { if (node.type !== 'submit') node.type = 'button'; });
    form.addEventListener('input', () => { if (editor.open) $('shopEditorTitle').textContent = editingId ? 'แก้ไขรายการงาน' : 'เพิ่มรายการใหม่'; });
    for (const id of ['jobDate','customerName','jobName','quantity']) $(id).setAttribute('autocomplete','off');
    const imageField = form.querySelector('.job-image-field');
    if (imageField) { const input = $('jobImageFile'); const drop = element('label','shop-image-upload'); drop.htmlFor = input.id; drop.innerHTML = icon('image')+'<span>เลือกภาพงาน<small>บีบอัดอัตโนมัติไม่เกิน 700 KB</small></span>'; input.before(drop); input.classList.add('shop-file-input'); }
    compactBody.addEventListener('click', event => {
      const row = event.target.closest('[data-shop-row]'); if (!row) return;
      const id = row.dataset.shopRow;
      if (event.target.closest('[data-shop-select]')) { const checkbox = [...$('jobRows').querySelectorAll('[data-select-id]')].find(node=>node.dataset.selectId === id); checkbox?.click(); updateCompactSelection(); return; }
      if (event.target.closest('[data-shop-edit]')) { startEdit(id); return; }
      if (event.target.closest('[data-job-image], a')) return;
      activeId = id; renderDetails(); markActive();
      if(matchMedia('(max-width:1100px)').matches)details.scrollIntoView({behavior:reduced()?'instant':'smooth',block:'start'});
    });
    $('shopSelectAll').addEventListener('change',event => { const checked=event.target.checked;const inputs=new Map([...$('jobRows').querySelectorAll('[data-select-id]')].map(node=>[node.dataset.selectId,node]));for(const row of currentRows) { const checkbox=inputs.get(String(row.id)); if(checkbox && checkbox.checked!==checked)checkbox.click(); } updateCompactSelection(); });
    $('jobRows').addEventListener('click',() => updateCompactSelection());
    $('clearSelectedPayments').addEventListener('click',updateCompactSelection);
    document.addEventListener('keydown',event=>{if(event.key==='Escape' && document.body.classList.contains('shop-nav-open'))closeNav();});
    $('searchInput').hidden = false; $('searchInput').placeholder = 'ค้นหาลูกค้าหรือชื่องาน…'; $('searchInput').setAttribute('aria-label','ค้นหาลูกค้าหรือชื่องาน');
    $('toggleSearch').hidden = true;
    // Observe text written by existing sync handlers rather than creating a second cloud state.
    new MutationObserver(()=>{ const text=$('syncStatus').textContent; cloud.classList.toggle('shop-cloud-error',/ไม่สำเร็จ|ไม่ได้|ผิดพลาด/.test(text)); }).observe($('syncStatus'),{subtree:true,childList:true,characterData:true});
    document.body.classList.add('shop-account-page', 'shop-ui'); mounted = true;
    renderRows(filteredRecords().sort((a,b)=>`${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)));
    if (new URLSearchParams(location.search).has('product')) openEditor();
    document.querySelectorAll('.shop-main-metrics .metric').forEach((node,i)=>{ if(!reduced())setTimeout(()=>animate(node,6,320),i*40); });
  }
  function openNav() { opener=document.activeElement; document.body.classList.add('shop-nav-open'); document.querySelector('main.app').inert=true; sidebar.inert=false; document.querySelector('.shop-menu-button').setAttribute('aria-expanded','true'); sidebar.querySelector('.shop-nav-close').focus(); }
  function closeNav() { document.body.classList.remove('shop-nav-open'); const app=document.querySelector('main.app');if(app)app.inert=false; document.querySelector('.shop-menu-button')?.setAttribute('aria-expanded','false'); if(opener?.isConnected)opener.focus(); }
  function openEditor() {
    if (!mounted || !editor) return;
    if (closing) { editor.getAnimations().forEach(a=>a.cancel()); closing=false; }
    opener = document.activeElement;
    $('shopEditorTitle').textContent = editingId ? 'แก้ไขรายการงาน' : 'เพิ่มรายการใหม่';
    if (!editor.open) editor.showModal();
    $('shopEditorTitle').focus({preventScroll:true});editor.scrollTop=0;
  }
  function closeEditor(force=false) {
    if(!editor?.open || closing || ($('jobForm').inert && force!==true))return;
    const finish=()=>{ editor.close(); closing=false; if(opener?.isConnected)opener.focus(); };
    if(reduced() || !editor.animate){finish();return;}
    closing=true;
    editor.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(24px)',opacity:0}],{duration:180,easing:'ease-out'}).finished.then(finish,()=>{closing=false;});
  }
  function saved(record) { if(!mounted)return; activeId=String(record.id); closeEditor(true); renderDetails(); markActive(); }
  function textCell(row, className, value) { const cell=element('td',className,value); row.append(cell); return cell; }
  function renderRows(rows) {
    currentRows=rows;
    if(!mounted)return;
    const signature=JSON.stringify(rows);
    const changed=signature!==lastSignature; lastSignature=signature;
    if(!rows.some(record=>String(record.id)===activeId))activeId=rows.length?String(rows[0].id):null;
    const fragment=document.createDocumentFragment();
    for(const record of rows){
      const id=String(record.id), row=element('tr'); row.dataset.shopRow=id;
      const selection=textCell(row,'shop-check'); const check=element('input'); check.type='checkbox'; check.dataset.shopSelect=id; check.checked=selectedIds.has(record.id); check.setAttribute('aria-label','เลือกรายการ '+record.name); selection.append(check);
      textCell(row,'shop-date',formatDate(record.date));
      const customer=textCell(row,'shop-customer');
      const focus=button(customerName(record),()=>{},null,'shop-record-link'); focus.setAttribute('aria-label',customerName(record)+' '+record.name+' ดูรายละเอียด'); customer.append(focus,element('span','shop-job-name',record.name));
      if(record.reference)customer.append(element('small','shop-reference',record.reference));
      textCell(row,'number',baht(record.saleTotal)); textCell(row,'number shop-balance',baht(balanceAmount(record)));
      const docs=textCell(row,'shop-docs');
      if(record.paymentSlipDataUrl || record.paymentSlipUrl){ const holder=element('span'); holder.innerHTML=slipLink(record); const link=holder.querySelector('a'); link.prepend(document.createRange().createContextualFragment(icon('receipt'))); docs.append(link); }
      if(typeof JobImages!=='undefined' && JobImages.metadata(record.jobImage)){const image=button('รูปงาน',()=>{},'image','shop-doc-link');image.dataset.jobImage=id;docs.append(image);}
      if(!docs.childElementCount)docs.append(element('span','shop-muted','—'));
      const edit=textCell(row,'shop-row-action'); const editButton=button('',()=>{},'edit','shop-icon-button'); editButton.dataset.shopEdit=id;editButton.setAttribute('aria-label','แก้ไข '+record.name); edit.append(editButton);
      fragment.append(row);
    }
    compactBody.replaceChildren(fragment); $('shopShownCount').textContent=`(${rows.length.toLocaleString('th-TH')})`;
    $('shopRecordCount').textContent=`แสดง ${rows.length.toLocaleString('th-TH')} รายการตามตัวกรอง`;
    markActive(); updateCompactSelection(); renderDetails();
    if(changed)animate(compactBody,4,210);
    // Keep search visible even when the original clear-search control resets its hidden state.
    $('searchInput').hidden=false;
  }
  function formatDate(value) {
    const match=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
    return match?`${Number(match[3])}/${Number(match[2])}/${String(Number(match[1])+543).slice(-2)}`:String(value||'—');
  }
  function updateCompactSelection() {
    if(!mounted)return;
    for(const input of compactBody.querySelectorAll('[data-shop-select]'))input.checked=[...selectedIds].some(id=>String(id)===input.dataset.shopSelect);
    const count=currentRows.filter(row=>selectedIds.has(row.id)).length;
    $('shopSelectAll').checked=!!currentRows.length && count===currentRows.length;
    $('shopSelectAll').indeterminate=count>0 && count<currentRows.length;
  }
  function markActive() { if(!mounted)return;for(const row of compactBody.querySelectorAll('[data-shop-row]'))row.classList.toggle('shop-active-row',row.dataset.shopRow===activeId); }
  function facts(items) {
    const grid=element('dl','shop-facts');
    for(const [label,value] of items){ const pair=element('div');pair.append(element('dt','',label),element('dd','',value));grid.append(pair); }
    return grid;
  }
  function disclosure(label, items, open=false) { const section=element('details','shop-disclosure');section.open=open;section.append(element('summary','',label),facts(items));return section; }
  function renderDetails() {
    if(!mounted)return;
    const record=currentRows.find(row=>String(row.id)===activeId);
    const wasId=details.dataset.recordId, opened=[...details.querySelectorAll('details')].map(node=>node.open);
    details.replaceChildren();details.dataset.recordId=record?String(record.id):'';
    const head=element('div','shop-details-head');head.append(element('h2','','รายละเอียดงาน'));
    if(record)head.append(button('แก้ไข',()=>startEdit(record.id),'edit','btn small ghost'));details.append(head);
    if(!record){ const empty=element('div','shop-detail-empty');empty.innerHTML=icon('receipt');empty.append(element('h3','','พร้อมดูรายละเอียดงาน'),element('p','','เลือกรายการในตาราง หรือเปลี่ยนช่วงเวลาเพื่อดูข้อมูล'));details.append(empty);return; }
    const badges=element('div','shop-badges');badges.append(element('span','shop-badge',record.category),element('span',balanceAmount(record)>0?'shop-badge shop-unpaid':'shop-badge shop-paid',paymentStatus(record)));details.append(badges);
    details.append(facts([['ชื่องาน',record.name],['ลูกค้า',customerName(record)],['ประเภทลูกค้า',customerType(record)]]));
    details.append(facts([['จำนวน',number(record.quantity||1,0)],['ขนาด',`${number(record.width)} × ${number(record.length)} ม.`],['พื้นที่',number(record.area)+' ตร.ม.'],['ราคาขาย',baht(record.saleTotal)],['ต้นทุน',baht(record.costTotal)],['กำไร',baht(record.profit)],['ชำระแล้ว',baht(paidAmount(record))],['ค้างเหลือ',baht(balanceAmount(record))]]));
    const docs=element('div','shop-detail-docs');
    const jobImage=typeof JobImages!=='undefined' && JobImages.metadata(record.jobImage);
    if(jobImage){const image=button('ดูรูปงาน',()=>{},'image','btn secondary');image.dataset.jobImage=String(record.id);docs.append(image);}
    if(record.paymentSlipDataUrl || record.paymentSlipUrl){const holder=element('span');holder.innerHTML=slipLink(record);const link=holder.querySelector('a');link.className='btn secondary';link.prepend(document.createRange().createContextualFragment(icon('receipt')));docs.append(link);}
    if(docs.childElementCount)details.append(docs);
    const same=wasId===String(record.id);
    details.append(disclosure('รายละเอียดต้นทุน', [['ราคาขาย / หน่วย',baht(record.saleRate)],['วัสดุ / ตร.ม.',baht(record.materialCost)],['หมึก / ตร.ม.',baht(record.inkCost)],['ไฟ / ตร.ม.',baht(record.electricityCost)],['Maintenance / ตร.ม.',baht(record.maintenanceCost)],['ต้นทุน / หน่วย',baht(record.costRate)],['ส่วนลด',baht(record.discount)]],same?opened[0]:false));
    const paymentItems=[['สถานะชำระ',paymentStatus(record)],['ช่องทางล่าสุด',record.paymentMethod||'ยังไม่ระบุ'],['หมายเหตุ',record.paymentMethodNote||'—']];
    if(record.reference)paymentItems.unshift(['อ้างอิง',record.reference]);
    if(typeof PaymentChannelData!=='undefined')for(const item of PaymentChannelData.readHistory(record.paymentHistory))paymentItems.push([`รับชำระ ${item.method||''}`,`${baht(item.amount)} · ${item.note||''}`]);
    details.append(disclosure('ข้อมูลการชำระและอ้างอิง',paymentItems,same?opened[1]:false));
    if(wasId!==String(record.id))animate(details,5,240);
  }
  document.addEventListener('DOMContentLoaded',mount);
  return {render:renderRows,openEditor,saved,formatDate};
})();
