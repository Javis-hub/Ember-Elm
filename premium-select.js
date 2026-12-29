(() => {
  'use strict';
  const controls = [];
  let open = null, cursor = -1, typeBuffer = '', typeTime = 0;
  const menu = document.createElement('div');
  menu.className = 'ee-select-menu'; menu.id = 'ee-select-listbox'; menu.setAttribute('role','listbox'); menu.hidden = true;
  document.body.append(menu);
  const icon = '<svg class="ee-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const names = {sortFilter:'Sort products',custState:'Delivery state',custArea:'Delivery area',directState:'Delivery state',directArea:'Delivery area'};
  function sync(c) {
    const option = c.select.options[c.select.selectedIndex];
    c.text.textContent = option?.textContent || 'Select an option';
    c.trigger.disabled = c.select.disabled;
    c.trigger.dataset.placeholder = String(!c.select.value);
    c.trigger.setAttribute('aria-required',String(c.select.required));
  }
  function syncAll() { controls.forEach(sync); if(open && (open.select.disabled || !open.trigger.getClientRects().length)) close(false); }
  function close(focus = true) {
    if (!open) return;
    const item = open; open = null; menu.hidden = true;
    item.trigger.setAttribute('aria-expanded','false'); item.trigger.removeAttribute('aria-activedescendant');
    if (focus && item.trigger.getClientRects().length) item.trigger.focus({preventScroll:true});
  }
  function position() {
    if(!open) return;
    const r = open.trigger.getBoundingClientRect(), gap = 7, margin = 9;
    if(r.bottom < 0 || r.top > innerHeight || !r.width) { close(false); return; }
    const width = Math.min(Math.max(r.width,205),innerWidth-2*margin);
    menu.style.width = width+'px'; menu.style.left = Math.max(margin,Math.min(r.left,innerWidth-width-margin))+'px';
    const below = innerHeight-r.bottom-gap-margin, above = r.top-gap-margin;
    const upwards = below < Math.min(menu.scrollHeight,240) && above > below;
    const available = Math.max(44,Math.min(320,upwards?above:below));
    menu.style.maxHeight = available+'px';
    menu.style.top = upwards ? Math.max(margin,r.top-gap-Math.min(menu.scrollHeight,available))+'px' : r.bottom+gap+'px';
  }
  function setCursor(index, scroll=true) {
    if(!open) return;
    const options=Array.from(menu.children);
    if(!options[index] || options[index].getAttribute('aria-disabled')==='true')return;
    cursor=index;
    options.forEach((o,i)=>o.dataset.active=String(i===cursor));
    open.trigger.setAttribute('aria-activedescendant',options[index].id);
    if(scroll)options[index].scrollIntoView({block:'nearest'});
  }
  function choose(index) {
    if(!open) return;
    const c=open, option=c.select.options[index];
    if(!option || option.disabled) return;
    c.select.selectedIndex=index;
    close(); sync(c);
    c.select.dispatchEvent(new Event('input',{bubbles:true}));
    c.select.dispatchEvent(new Event('change',{bubbles:true}));
    syncAll();
  }
  function renderMenu() {
    if(!open)return;
    const c=open; menu.replaceChildren();
    menu.setAttribute('aria-label',c.trigger.getAttribute('aria-label'));
    Array.from(c.select.options).forEach((opt,i)=>{
      const item=document.createElement('div');item.className='ee-select-option';item.id='ee-select-option-'+i;item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(i===c.select.selectedIndex));item.setAttribute('aria-disabled',String(opt.disabled));
      const label=document.createElement('span');label.textContent=opt.textContent;item.append(label);
      if(i===c.select.selectedIndex){const check=document.createElement('span');check.className='ee-select-check';check.textContent='✓';check.setAttribute('aria-hidden','true');item.append(check)}
      item.addEventListener('pointermove',()=>setCursor(i,false));
      item.addEventListener('click',()=>choose(i));menu.append(item);
    });
    menu.hidden=false; position();
    const selected=c.select.selectedIndex;
    setCursor(selected>=0&&!c.select.options[selected]?.disabled?selected:Array.from(c.select.options).findIndex(o=>!o.disabled),false);
    if(cursor>=0)menu.children[cursor]?.scrollIntoView({block:'nearest'});
  }
  function show(c) {
    if(c.select.disabled)return;
    if(open===c){close();return}
    close(false);open=c;cursor=-1;typeBuffer='';
    c.trigger.setAttribute('aria-expanded','true');renderMenu();
  }
  function move(step) {
    if(!open)return; const n=open.select.options.length;
    for(let count=1;count<=n;count++){const i=(cursor+step*count+n*2)%n;if(!open.select.options[i].disabled){setCursor(i);break}}
  }
  function key(c,e) {
    if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(e.key)) {
      e.preventDefault();
      if(open!==c){show(c);return;}
      if(e.key==='ArrowDown')move(1);
      else if(e.key==='ArrowUp')move(-1);
      else if(e.key==='Home')setCursor(Array.from(c.select.options).findIndex(o=>!o.disabled));
      else if(e.key==='End')setCursor(Array.from(c.select.options).findLastIndex(o=>!o.disabled));
      else choose(cursor);
    } else if(e.key==='Escape' && open===c){e.preventDefault();e.stopPropagation();close();}
    else if(e.key==='Tab' && open===c)close(false);
    else if(e.key.length===1 && !e.ctrlKey&&!e.metaKey&&!e.altKey) {
      if(open!==c)show(c);
      const now=Date.now();typeBuffer=(now-typeTime>600?'':typeBuffer)+e.key.toLowerCase();typeTime=now;
      const i=Array.from(c.select.options).findIndex(o=>!o.disabled&&o.textContent.trim().toLowerCase().startsWith(typeBuffer));
      if(i>=0){e.preventDefault();setCursor(i);}
    }
  }
  document.querySelectorAll('select').forEach(select=>{
    if(select.multiple || select.size>1)return;
    const wrap=document.createElement('span');wrap.className='ee-select'+(select.id==='sortFilter'?' ee-select--sort':'');
    select.before(wrap);wrap.append(select);
    select.classList.add('ee-select-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    const trigger=document.createElement('button');trigger.type='button';trigger.className='ee-select-trigger';trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',menu.id);trigger.setAttribute('aria-label',names[select.id]||select.getAttribute('aria-label')||'Choose an option');
    const text=document.createElement('span');text.className='ee-select-text';trigger.append(text);trigger.insertAdjacentHTML('beforeend',icon);wrap.append(trigger);
    const c={select,trigger,text};controls.push(c);sync(c);
    trigger.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(c)});
    trigger.addEventListener('keydown',e=>key(c,e));
    trigger.addEventListener('focus',()=>sync(c));
    select.addEventListener('change',()=>sync(c));
    select.addEventListener('invalid',e=>{e.preventDefault();sync(c);trigger.focus();trigger.setAttribute('aria-invalid','true');});
    select.addEventListener('change',()=>trigger.removeAttribute('aria-invalid'));
    new MutationObserver(()=>{sync(c);if(open===c){if(select.disabled)close(false);else renderMenu();}}).observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','required','selected']});
  });
  document.addEventListener('pointerdown',e=>{if(open&&!menu.contains(e.target)&&!open.trigger.contains(e.target))close(false);},true);
  document.addEventListener('click',()=>requestAnimationFrame(syncAll));
  document.addEventListener('change',()=>requestAnimationFrame(syncAll));
  window.addEventListener('resize',position);
  document.addEventListener('scroll',e=>{if(open && e.target!==menu)position();},true);
  window.addEventListener('pageshow',syncAll);
})();