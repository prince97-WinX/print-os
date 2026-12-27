/* Shared workspace navigation only; page controllers own records, auth and sync.
 * Design craft informed by unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
 */
(() => {
  'use strict';
  const header = document.querySelector('[data-workspace-label]');
  if (!header) return;
  const library = header.dataset.workspaceLabel === 'คลังความรู้';
  const svg = path => `<svg class="shop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const paths = {
    home:'<path d="m3 10 9-7 9 7v10H5V10m4 10v-7h6v7"/>',
    book:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6m-6 4h6m-6 4h4"/>',
    library:'<path d="M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',
    printer:'<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/>',
    video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3V9Z"/>'
  };
  const sidebar = document.createElement('aside');
  sidebar.className = 'shop-sidebar'; sidebar.id = 'workspaceSidebar'; sidebar.setAttribute('aria-label','เมนูหลัก');
  sidebar.innerHTML = '<button class="shop-nav-close" type="button" aria-label="ปิดเมนู">×</button><a class="shop-logo" href="index.html" aria-label="ปริ้นอิมเมจ หน้าหลัก"><img src="assets/print-image-logo.jpg" alt="ปริ้นอิมเมจ PRINT IMAGE" width="1774" height="887"></a>';
  const nav = header.querySelector('nav'); nav.className = 'shop-nav';
  for (const link of nav.querySelectorAll('a')) {
    const href=link.getAttribute('href'), name=href==='index.html'?'home':href==='accounts.html'?'book':href==='knowledge.html'?'library':href==='watchflow.html'?'video':'printer';
    if(href==='accounts.html')link.textContent='สมุดบัญชี';
    link.insertAdjacentHTML('afterbegin',svg(paths[name]));
  }
  sidebar.append(nav);
  const bottom=document.createElement('div');bottom.className='shop-sidebar-bottom';bottom.innerHTML=`<div class="notebook-sidebar-note">${library?'คลังความรู้ของเรา':'สมุดบัญชีของร้าน'}<br><span>${library?'ลิงก์ · วิดีโอ · โน้ต':'รายรับ · รายจ่าย · สลิป'}</span></div><div class="shop-ink-dots" aria-hidden="true"><i></i><i></i><i></i></div>`;
  sidebar.append(bottom);document.body.prepend(sidebar);
  const menu=document.createElement('button');menu.type='button';menu.className='shop-menu-button';menu.setAttribute('aria-label','เปิดเมนู');menu.setAttribute('aria-controls',sidebar.id);menu.setAttribute('aria-expanded','false');menu.innerHTML=svg('<path d="M4 6h16M4 12h16M4 18h16"/>');header.prepend(menu);
  const brand=header.querySelector('.brand');brand.className='shop-wordmark';brand.replaceChildren(document.createTextNode('PRINT OS '));const separator=document.createElement('span');separator.textContent='/';const label=document.createElement('strong');label.textContent=header.dataset.workspaceLabel;brand.append(separator,label);
  const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='shop-nav-backdrop';backdrop.tabIndex=-1;backdrop.setAttribute('aria-label','ปิดเมนู');document.body.append(backdrop);
  let previous;
  function close(){document.body.classList.remove('shop-nav-open');document.querySelector('.shell').inert=false;header.inert=false;menu.setAttribute('aria-expanded','false');sidebar.inert=matchMedia('(max-width:820px)').matches;if(previous){previous.focus();previous=null;}}
  menu.addEventListener('click',()=>{previous=document.activeElement;document.body.classList.add('shop-nav-open');document.querySelector('.shell').inert=true;header.inert=true;sidebar.inert=false;menu.setAttribute('aria-expanded','true');sidebar.querySelector('.shop-nav-close').focus();});
  sidebar.querySelector('.shop-nav-close').addEventListener('click',close);backdrop.addEventListener('click',close);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('shop-nav-open'))close();});
  const mobile=matchMedia('(max-width:820px)');mobile.addEventListener('change',close);close();
  // A short cross-fade follows the existing render; no record state is duplicated here.
  let active='';
  const books=document.getElementById('books');
  if(books)new MutationObserver(()=>{const id=document.querySelector('#books .book[aria-pressed=true]')?.getAttribute('aria-label');if(id===active)return;active=id;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelector('.overview').animate([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});}).observe(books,{childList:true});
})();
