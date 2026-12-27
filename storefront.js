/* Storefront interactions. No account data, network submission or order creation. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),menu=$('mobileMenu'),toggle=$('menuToggle');
  function closeMenu(focus=false){menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','เปิดเมนู');if(focus)toggle.focus();}
  toggle.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'ปิดเมนู':'เปิดเมนู');});
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>closeMenu()));
  document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden)closeMenu(true);});
  matchMedia('(min-width:761px)').addEventListener('change',event=>{if(event.matches)closeMenu();});
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  if('IntersectionObserver' in window&&!reduced.matches){
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}},{threshold:.08,rootMargin:'0px 0px 24px 0px'});
    document.documentElement.classList.add('motion-ready');document.querySelectorAll('.reveal').forEach(node=>observer.observe(node));
    reduced.addEventListener('change',event=>{if(event.matches){document.documentElement.classList.remove('motion-ready');observer.disconnect();}});
  }
  document.querySelectorAll('[data-service]').forEach(link=>link.addEventListener('click',()=>{$('briefService').value=link.dataset.service;$('briefStatus').textContent='เลือก '+link.dataset.service+' ไว้ให้แล้ว';}));
  function brief(){
    const quantity=$('briefQuantity').value,date=$('briefDate').value;
    const day=date?new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'long',year:'numeric'}).format(new Date(date+'T12:00:00')):'ยังไม่ระบุ';
    return ['สวัสดีครับ/ค่ะ อยากสอบถามงานพิมพ์กับปริ้นอิมเมจ','ประเภทงาน: '+$('briefService').value,'ขนาด: '+($('briefSize').value.trim()||'ขอคำแนะนำ'),'จำนวน: '+(quantity||'ขอคำแนะนำ'),'วันที่ต้องการใช้: '+day,'รายละเอียดเพิ่มเติม: '+($('briefNote').value.trim()||'ไม่มี')].join('\n');
  }
  $('briefForm').addEventListener('submit',async event=>{
    event.preventDefault();const text=brief(),button=$('copyBrief');button.disabled=true;$('briefText').value=text;
    try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(text);$('briefFallback').hidden=true;$('briefStatus').textContent='คัดลอกแล้ว · เก็บไว้คุยกับร้าน รายละเอียดยังไม่ได้ถูกส่ง';}
    catch{$('briefFallback').hidden=false;$('briefFallback').open=true;$('briefStatus').textContent='คัดลอกอัตโนมัติไม่ได้ เลือกข้อความด้านล่างเพื่อคัดลอกเอง';$('briefText').focus();$('briefText').select();}
    finally{button.disabled=false;}
  });
  const dialog=$('workDialog');let workOpener=null,downOutside=false;
  const captions={poster:{title:'โปสเตอร์บริการปริ้นอิมเมจ',type:'งานออกแบบของร้าน',note:'ตัวอย่างงานออกแบบโปสเตอร์ประชาสัมพันธ์บริการของปริ้นอิมเมจ'},brand:{title:'สีที่เป็นตัวตนของเรา',type:'อัตลักษณ์แบรนด์',note:'โลโก้ปริ้นอิมเมจ สีฟ้า ชมพู เหลือง และพื้นดำด้าน'},sticker:{title:'สติ๊กเกอร์ที่เข้ากับแบรนด์',type:'ภาพจำลองรูปแบบงาน',note:'ภาพจำลองเพื่อแสดงรูปแบบสติ๊กเกอร์ ไม่ใช่ภาพถ่ายชิ้นงานที่ผลิตจริง'}};
  document.querySelectorAll('[data-work]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.work,caption=captions[key];workOpener=button;$('workDialogTitle').textContent=caption.title;$('workDialogType').textContent=caption.type;$('workDialogNote').textContent=caption.note;
    const source=button.querySelector('.work-image'),content=$('workDialogContent');content.replaceChildren();
    if(key==='sticker')content.append(source.cloneNode(true));
    else{const original=source.querySelector('img'),image=document.createElement('img');image.src=original.getAttribute('src');image.alt=original.alt;content.append(image);}
    dialog.showModal();$('closeWork').focus();
  }));
  $('closeWork').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{workOpener?.focus({preventScroll:true});$('workDialogContent').replaceChildren();});
  const outside=event=>{const r=dialog.getBoundingClientRect();return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;};
  dialog.addEventListener('pointerdown',event=>{downOutside=event.target===dialog&&outside(event);});
  dialog.addEventListener('click',event=>{if(downOutside&&event.target===dialog&&outside(event))dialog.close();downOutside=false;});
  $('workContact').addEventListener('click',()=>{dialog.close();$('briefService').value=$('workDialogTitle').textContent.includes('สติ๊กเกอร์')?'สติ๊กเกอร์และฉลาก':'ออกแบบงานพิมพ์';});
  $('year').textContent=String(new Date().getFullYear());
})();
