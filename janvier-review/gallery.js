(() => {
  'use strict';
  const g = document.querySelector('#gallery');
  const $ = sel => g.querySelector(sel);
  const esc = x => String(x).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('œ','oe').replace(/[^a-z0-9]+/g,'');
  const categories = {R:'Bagues', E:'Boucles d’oreilles', N:'Colliers', B:'Bracelets', H:'Épingles à cheveux'};
  const prices = p => '€' + p.price.toFixed(2).replace('.',',');
  const db = window.CATALOG.map((p,id)=>({...p, id, availability:[p.available?'En stock':'En rupture de stock'], keywords:normalize([p.name,p.sku,p.material,categories[p.category],...p.metal,...p.stone,...p.style].join(' '))}));
  const maxPrice = Math.max(...db.map(x=>x.price));
  const featured = ['R13','R5','E37'].map(k=>db.find(p=>p.sku===k)).filter(Boolean);
  const sets = ['N','B','E','R','E','R','N','E','B','R','H'].map(k=>k);
  const buckets = Object.fromEntries(Object.keys(categories).map(k=>[k,db.filter(x=>x.category===k&&!featured.includes(x))]));
  while (featured.length<db.length) for (const k of sets) if (buckets[k].length) featured.push(buckets[k].shift());
  const all = 'Tous les bijoux';
  const collectionTabs = [
    [all,'all'],...['R','E','N','B'].map(key=>[categories[key],'category',key]),
    ['Best-sellers','best'],['Nouveautés','new'],['Bijoux en Argent 925','metal','Argent 925'],
    ['Doré à l’or fin 18k','metal','Doré à l’or fin 18k'],['Bijoux en jade naturel','stone','Jade naturel'],
    ['Perles de culture','stone','Perles de culture'],[categories.H,'category','H']
  ];
  const facets = [['metal','Métal'],['category','Type de bijou'],['style','Style'],['stone','Pierre & perle'],['format','Longueur & format'],['price','Prix'],['availability','Disponibilité']];
  const attrs = (p,k) => k==='category'?[p.category]:p[k];
  const sorts = [['default','Le plus pertinent'],['best','Meilleures ventes'],['az','Par ordre alphabétique, A à Z'],['za','Par ordre alphabétique, Z à A'],['low','Prix croissant'],['high','Prix décroissant'],['new','Du plus récent au plus ancien'],['old','Du plus ancien au plus récent']];
  const sorter = '<label class="jg-sort">Trier par<select aria-label="Trier par">'+sorts.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label>';
  const filterIcon = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 7h6m4 0h10M2 17h12m4 0h4"/><circle cx="10" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/></svg>';
  const close = '<button type="button" class="jg-close" aria-label="Fermer">×</button>';
  let chosen={}, mode='all', order='default', focused=null, index=0;
  let priceView='normal', tierFilter='all';
  const metaOf = sku => window.SOLDES_META?.[sku] || null;
  const tierPct = pool => ({B1:60, B2:40, A2C:20}[pool] || 0);
  const fmtEur = v => Number(v).toFixed(2).replace('.',',') + ' €';
  const fieldOptions = (key) => {
    if(key==='price') return '<div class="jg-bounds"><label>De (€)<input type="number" inputmode="decimal" min="0" max="'+maxPrice+'" placeholder="0" id="jg-min"></label><label>À (€)<input type="number" inputmode="decimal" min="0" max="'+maxPrice+'" placeholder="'+maxPrice+'" id="jg-max"></label></div>';
    const options=key==='category'?Object.keys(categories):[...new Set(db.flatMap(p=>attrs(p,key)))];
    return options.map(value=>'<label><input type="checkbox" name="'+key+'" value="'+esc(value)+'"><span>'+esc(key==='category'?categories[value]:value)+' <small>('+db.filter(p=>attrs(p,key).includes(value)).length+')</small></span></label>').join('');
  };
  const tierFilters = [
    ['all','全部 97 款'],
    ['B1','−60 %（4折 · 11款）'],
    ['B2','−40 %（6折 · 10款）'],
    ['A2C','−20 %（8折 · 66款）'],
    ['A1','正价不降（9款）'],
    ['instock','仅看在库（96款）']
  ];
  g.lang='fr';
  g.innerHTML=`
    <div class="jg-top">
      <div class="jg-crumb"><button type="button" data-clear>Accueil</button> / <span>${all}</span></div>
      <h1>TOUS LES BIJOUX</h1>
      <p>Bagues, boucles d’oreilles, colliers et bracelets. Découvrez les créations de LIÁN Bijoux Paris, à porter seules ou en accumulation.</p>
      <div class="jg-mode-row" lang="zh-CN">
        <div class="jg-view-seg" role="group" aria-label="切换价格视图">
          <button type="button" data-pview="normal" aria-pressed="true">日常正价视图</button>
          <button type="button" data-pview="soldes" aria-pressed="false">1月6日冬促四档实付视图</button>
        </div>
        <span class="jg-stock-summary">共 97 款精修图（当前在库 96 款 · N2 已售罄）· 全店实时总库存 385 件</span>
      </div>
      <div class="jg-tier-bar" lang="zh-CN" hidden>
        ${tierFilters.map(([k,l])=>'<button type="button" data-tier="'+k+'" aria-pressed="'+(k==='all')+'">'+esc(l)+'</button>').join('')}
      </div>
      <div class="jg-query" hidden><input type="search" aria-label="Rechercher un bijou" placeholder="Rechercher un bijou, une matière ou une référence" autocomplete="off">${close}</div>
      <nav class="jg-tabs" aria-label="Catégories de bijoux">${collectionTabs.map(([title],i)=>'<button type="button" data-tab="'+i+'">'+esc(title)+'</button>').join('')}</nav>
    </div>
    <div class="jg-strip">Livraison offerte dès 89 € <span>·</span> <a href="https://lianbijouxparis.com/collections/voir-tout" target="_blank" rel="noopener noreferrer">Découvrir</a></div>
    <div class="jg-outer">
      <div class="jg-toolbar"><button type="button" id="jg-toggle" aria-expanded="true" aria-controls="jg-filters">${filterIcon}<span>Masquer les filtres</span></button><button type="button" id="jg-open">${filterIcon}Filtrer et trier</button><span class="jg-count" aria-live="polite"></span>${sorter}</div>
      <div class="jg-pills"></div>
      <div class="jg-layout">
        <aside class="jg-left"><div id="jg-filters">
          ${facets.map(([key,label])=>'<details><summary>'+label+'</summary><div class="jg-list">'+fieldOptions(key)+'</div></details>').join('')}
        </div></aside>
        <div class="jg-results">
          <div class="jg-grid"></div>
          <div class="jg-empty" hidden><p>Aucun bijou ne correspond à votre recherche.</p><button type="button" data-clear>Effacer les filtres</button></div>
        </div>
      </div>
    </div>
    <dialog id="jg-sheet" aria-label="Filtrer et trier">
      <div class="jg-sheethead">Filtrer et trier${close}</div>
      <div class="jg-sheetbody">${sorter}</div>
      <div class="jg-sheetfoot"><button type="button" data-clear>Tout effacer</button><button type="button" id="jg-apply">Voir les résultats</button></div>
    </dialog>
    <dialog id="jg-light" aria-labelledby="jg-name">
      ${close}
      <div class="jg-detail">
        <div class="jg-slides">
          <button type="button" class="jg-enlarge" aria-label="Agrandir la photo" aria-pressed="false"><img alt=""></button>
          <div class="jg-carousel">
            <button type="button" data-step="-1" aria-label="Photo précédente"></button>
            <div id="jg-thumbs"></div>
            <button type="button" data-step="1" aria-label="Photo suivante"></button>
          </div>
        </div>
        <div class="jg-caption">
          <div class="jg-ref"></div><h2 id="jg-name"></h2><p class="jg-material"></p><p class="jg-price"></p>
          <div class="jg-pdp-tier" lang="zh-CN" hidden></div>
          <div class="jg-pdp-meta" lang="zh-CN"></div>
          <a target="_blank" rel="noopener noreferrer">Voir sur le site LIÁN</a>
        </div>
      </div>
    </dialog>`;
  const filters=$('#jg-filters'),grid=$('.jg-grid'),query=$('.jg-query input'),min=$('#jg-min'),max=$('#jg-max'),tabs=$('.jg-tabs'),sheet=$('#jg-sheet'),light=$('#jg-light'), large=$('.jg-enlarge'), photo=large.querySelector('img');
  function clear(keepQuery=false){
    chosen={};mode='all';order='default';min.value=max.value='';
    filters.querySelectorAll('input[type=checkbox]').forEach(x=>x.checked=false);
    if(!keepQuery){query.value='';$('.jg-query').hidden=true;}
  }
  function select(action,value){
    clear();
    if (action==='category' && categories[value] || ['metal','stone','style'].includes(action)&&value) {
      chosen[action]=[value];
      for(const el of filters.querySelectorAll('input[type=checkbox]')) el.checked=el.name===action&&el.value===value;
    }else if(action==='best'||action==='new') {
      mode=action;
      if(action==='new') order='new';
    }
    tabs.scrollLeft=0;
    draw();
    const selected=tabs.querySelector('[aria-pressed=true]');
    if(selected) tabs.scrollLeft=Math.max(0,selected.offsetLeft-(tabs.clientWidth-selected.offsetWidth)/2);
  }
  function card(p,i){
    const main=p.images[0], alternate=p.images[1];
    const swatch=p.stone.includes('Jade naturel')?'jade':p.material.includes('doré')?'gold':'silver';
    const sm=metaOf(p.sku);
    const pct=sm?tierPct(sm.pool):0;
    const isSoldesItem=priceView==='soldes' && sm && !sm.soldOut && pct>0;
    let flag='', saleBadge='', priceBlock='<span class="jg-eur">'+prices(p)+'</span>';
    if(sm){
      if(sm.soldOut) flag='<span class="jg-media-flag danger" lang="zh-CN">已售罄</span>';
      else if(sm.lowStockAlert) flag='<span class="jg-media-flag warn" lang="zh-CN">'+esc(sm.lowStockAlert)+'</span>';
    }
    if(isSoldesItem){
      saleBadge='<span class="jg-sale-badge">SOLDES</span>';
      priceBlock='<span class="jg-sale-price"><s class="jg-orig">'+fmtEur(sm.origPrice||p.price)+'</s><strong class="jg-now">'+fmtEur(sm.soldesPrice)+'</strong><span class="jg-off'+(sm.pool==='B1'?' max':'')+'">−'+pct+' %</span></span>';
    }else if(priceView==='soldes' && sm){
      if(sm.soldOut) priceBlock='<span class="jg-eur">'+prices(p)+'</span><span class="jg-soldes-pill soldout">Épuisé · 集合排除</span>';
      else if(sm.pool==='A1') priceBlock='<span class="jg-eur">'+prices(p)+'</span><span class="jg-soldes-pill a-tier">Plein tarif · 正价不降</span>';
    }
    return `<button type="button" class="jg-item" data-id="${p.id}" aria-label="${esc(p.name)}, ${esc(p.sku)}, ${prices(p)}">
      <span class="jg-media">${flag}${saleBadge}<img src="${esc(main)}" loading="${i<6?'eager':'lazy'}" width="768" height="768" decoding="async" alt="${esc(p.name)}">${alternate?'<img loading="lazy" decoding="async" src="'+esc(alternate)+'" width="768" height="768" alt="">':''}</span>
      <span class="jg-info"><span class="jg-title">${esc(p.name)}</span><span class="jg-mat">${esc(p.material)}</span>${priceBlock}<span class="jg-tone ${swatch}" aria-hidden="true"></span></span>
    </button>`;
  }
  function draw(){
    const term=normalize(query.value);
    const limitLow=min.value===''?0:Number(min.value),limitHigh=max.value===''?Infinity:Number(max.value);
    const rows=featured.filter(p=>{
      const sm=metaOf(p.sku);
      if(priceView==='soldes'&&tierFilter!=='all'){
        if(tierFilter==='instock'){if(sm?.soldOut)return false;}
        else if(sm?.pool!==tierFilter)return false;
      }
      return (mode!=='best'||p.bestseller)&&p.price>=limitLow&&p.price<=limitHigh&&(!term||p.keywords.includes(term))&&Object.keys(chosen).every(key=>chosen[key].some(v=>attrs(p,key).includes(v)));
    });
    const compare={low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,az:(a,b)=>a.name.localeCompare(b.name,'fr'),za:(a,b)=>b.name.localeCompare(a.name,'fr'),best:(a,b)=>Number(b.bestseller)-Number(a.bestseller),new:(a,b)=>a.id-b.id,old:(a,b)=>b.id-a.id};
    if(compare[order]) rows.sort(compare[order]);
    g.querySelectorAll('.jg-sort select').forEach(sel=>sel.value=order);
    grid.innerHTML=rows.map(card).join('');
    $('.jg-empty').hidden=!!rows.length;
    const count=rows.length+' produit'+(rows.length===1?'':'s');
    $('.jg-count').textContent=count;
    $('#jg-apply').textContent=rows.length?'Voir '+count:'Aucun résultat';
    const active=Object.entries(chosen).flatMap(([k,v])=>v.map(x=>[k,x]));
    if(min.value||max.value) active.push(['price', (min.value||0)+' € – '+(max.value||maxPrice)+' €']);
    const pill=$('.jg-pills');
    pill.innerHTML=active.map(([k,v],i)=>'<button type="button" aria-label="Retirer '+esc(k==='category'?categories[v]:v)+'" data-remove="'+i+'">'+esc(k==='category'?categories[v]:v)+' ×</button>').join('')+((active.length||mode!=='all'||term)?'<button type="button" data-clear>Tout effacer</button>':'');
    pill.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
      const [k,v]=active[+b.dataset.remove];
      if(k==='price') min.value=max.value='';
      else {
        filters.querySelectorAll('input[type=checkbox]').forEach(x=>{if(x.name===k&&x.value===v)x.checked=false;});
        readFilters();
      }
      draw();
    });
    tabs.querySelectorAll('button').forEach((b,i)=>{
      const [,action,val]=collectionTabs[i];
      b.setAttribute('aria-pressed',String(action==='all'?mode==='all'&&!active.length:action===mode||Boolean(chosen[action]?.includes(val))));
    });
  }
  function readFilters(){
    chosen={};
    for(const x of filters.querySelectorAll('input:checked')) (chosen[x.name]||=[]).push(x.value);
  }
  filters.addEventListener('input',()=>{readFilters();draw();});
  query.oninput=draw;
  $('.jg-query .jg-close').onclick=()=>{query.value='';$('.jg-query').hidden=true;draw();};
  query.onkeydown=e=>{if(e.key==='Escape')$('.jg-query .jg-close').click();};
  g.querySelectorAll('[data-pview]').forEach(b=>b.onclick=()=>{
    priceView=b.dataset.pview;
    g.querySelectorAll('[data-pview]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    $('.jg-tier-bar').hidden=priceView!=='soldes';
    if(priceView!=='soldes') tierFilter='all';
    g.querySelectorAll('[data-tier]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tier===tierFilter)));
    draw();
  });
  g.querySelectorAll('[data-tier]').forEach(b=>b.onclick=()=>{
    tierFilter=b.dataset.tier;
    g.querySelectorAll('[data-tier]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    draw();
  });
  tabs.onclick=e=>{const b=e.target.closest('button');if(b)select(...collectionTabs[+b.dataset.tab].slice(1));};
  g.addEventListener('click',e=>{if(e.target.closest('[data-clear]')) {clear();tabs.scrollLeft=0;draw();}});
  g.querySelectorAll('.jg-sort select').forEach(sel=>sel.onchange=()=>{order=sel.value;draw();});
  $('#jg-toggle').onclick=()=>{
    const hidden=$('.jg-layout').classList.toggle('jg-flat');
    $('#jg-toggle').setAttribute('aria-expanded',String(!hidden));
    $('#jg-toggle span').textContent=hidden?'Afficher les filtres':'Masquer les filtres';
  };
  $('#jg-open').onclick=()=>{$('.jg-sheetbody').append(filters);sheet.showModal();};
  sheet.onclose=()=>$('.jg-left').append(filters);
  $('#jg-apply').onclick=()=>sheet.close();
  for(const dialog of [sheet,light]){
    dialog.querySelector('.jg-close').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog&&!(e.clientX>=dialog.getBoundingClientRect().left&&e.clientX<=dialog.getBoundingClientRect().right&&e.clientY>=dialog.getBoundingClientRect().top&&e.clientY<=dialog.getBoundingClientRect().bottom))dialog.close();};
  }
  window.matchMedia('(min-width: 990px)').addEventListener('change',e=>{if(e.matches&&sheet.open)sheet.close();});
  function zoom(on){
    large.setAttribute('aria-pressed',String(on));
    large.setAttribute('aria-label',on?'Réduire la photo':'Agrandir la photo');
    if(!on) photo.style.transformOrigin='center';
  }
  function pan(e){
    const b=large.getBoundingClientRect();
    photo.style.transformOrigin=((e.clientX-b.left)*100/b.width)+'% '+((e.clientY-b.top)*100/b.height)+'%';
  }
  large.onclick=e=>{const next=large.getAttribute('aria-pressed')!=='true';zoom(next);if(next&&e.detail)pan(e);};
  large.onpointermove=e=>{if(large.getAttribute('aria-pressed')==='true')pan(e);};
  let touchStart;
  large.ontouchstart=e=>{touchStart=e.touches[0];};
  large.ontouchend=e=>{
    if(!touchStart||large.getAttribute('aria-pressed')==='true') return;
    const dx=e.changedTouches[0].clientX-touchStart.clientX,dy=e.changedTouches[0].clientY-touchStart.clientY;
    if(Math.abs(dx)>Math.max(40,Math.abs(dy))){if(e.cancelable)e.preventDefault();show(index+(dx<0?1:-1));}
  };
  function show(n){
    const p=focused;
    index=(n+p.images.length)%p.images.length;
    zoom(false);
    photo.src=p.zoomImages?.[index]||p.images[index];
    photo.alt=p.name+' · '+(index+1)+' / '+p.images.length;
    $('#jg-thumbs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  }
  function inspect(p){
    focused=p;
    const sm=metaOf(p.sku);
    const pct=sm?tierPct(sm.pool):0;
    $('#jg-name').textContent=p.name;
    $('.jg-ref').textContent=categories[p.category]+' · '+p.sku.replaceAll('+',' / ')+(sm?' · '+sm.zhName:'');
    $('.jg-material').textContent=p.material;
    const priceEl=$('.jg-price');
    if(priceView==='soldes' && sm && !sm.soldOut && pct>0){
      priceEl.innerHTML='<span class="jg-sale-price jg-sale-price--pdp"><s class="jg-orig">'+fmtEur(sm.origPrice||p.price)+'</s><strong class="jg-now">'+fmtEur(sm.soldesPrice)+'</strong><span class="jg-off'+(sm.pool==='B1'?' max':'')+'">−'+pct+' %</span></span>';
    }else{
      priceEl.textContent=prices(p);
    }
    const tierEl=$('.jg-pdp-tier'), metaEl=$('.jg-pdp-meta');
    if(sm && (priceView==='soldes' || sm.soldOut)){
      tierEl.hidden=false;
      tierEl.className='jg-pdp-tier'+(sm.soldOut?' soldout':pct>0?' soldes':'');
      tierEl.textContent=sm.soldOut
        ?'当前已售罄（0 库存），1 月 6 日冬促集合自动排除。'
        :sm.pool==='A1'
        ?'A1 红人主力池：冬促守正价不降价，零促销角标。'
        :sm.tierZh+' · 按 100% 吊牌价直算（自动在购物车结算）。';
    }else{
      tierEl.hidden=true;
    }
    if(sm){
      metaEl.textContent='现网库存：'+sm.liveStock+' 件'+(sm.splitNote?'（'+sm.splitNote+'）':'')+(sm.lowStockAlert&&!sm.soldOut?' · 浅库存提醒':'');
    }else{
      metaEl.textContent='';
    }
    $('.jg-caption a').href=p.url;
    $('.jg-carousel').hidden=p.images.length<2;
    $('#jg-thumbs').innerHTML=p.images.map((src,i)=>'<button type="button" data-index="'+i+'" aria-label="Photo '+(i+1)+'"><img alt="" src="'+esc(src)+'"></button>').join('');
    show(0);light.showModal();light.scrollTop=0;
  }
  grid.onclick=e=>{const b=e.target.closest('.jg-item');if(b) inspect(db[+b.dataset.id]);};
  $('#jg-thumbs').onclick=e=>{const b=e.target.closest('button');if(b)show(+b.dataset.index);};
  light.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>show(index+Number(b.dataset.step)));
  light.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)) {e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}};
  window.galleryAction=(action,value)=>{
    if(action==='search'){
      $('.jg-query').hidden=false;query.focus({preventScroll:true});query.select();
    }else select(action,value);
  };
  draw();
})();
