(() => {
'use strict';
const $ = id => document.getElementById(id);
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const official = 'https://lianbijouxparis.com';
const action = (label,act,value='') => '<button data-act="'+act+'" data-value="'+value+'">'+label+'</button>';
const categories = action('Tous les bijoux','all')+Object.entries({R:'Bagues',E:'Boucles d’oreilles',N:'Colliers',B:'Bracelets',H:'Épingles à cheveux'}).map(([v,label])=>action(label,'category',v)).join('');
const collections=['Éclat de Perle','Nouvelle Élégance Chinoise','Floraison Éternelle'].map(x=>action(x,'style',x)).join('');
const maison = $('shop-end').querySelector('div').innerHTML;
const dropdown=(name,items)=>'<details><summary>'+name+icon('down')+'</summary><div class="nav-options">'+items+'</div></details>';
const newest=action('Nouveautés','new')+action('Best-sellers','best');
const search='<button aria-label="Rechercher" data-act="search">'+icon('search')+'</button>';
const header = '<div class="delivery"><span>✦</span> Expédié depuis Paris (24–48h) · Livraison offerte dès 89 €</div>'+
'<header class="sitehead"><div class="head-in"><div class="shop-compact"><details><summary aria-label="Menu">'+icon('menu')+'</summary><div class="nav-options">'+newest+categories+collections+maison+'</div></details>'+search+'</div>'+
'<button class="logo" data-act="all"><img src="lian.svg" alt="LIÁN Bijoux Paris"></button>'+
'<nav class="shop-links" aria-label="Boutique">'+newest+dropdown('Bijoux',categories)+dropdown('Collections',collections)+dropdown('La Maison',maison)+'</nav>'+
'<div class="shop-actions">'+search.replace('<button ','<button class="search-desktop" ')+'<a href="'+official+'/account" aria-label="Compte" rel="noopener" target="_blank">'+icon('account')+'</a><a href="'+official+'/cart" aria-label="Panier" rel="noopener" target="_blank">'+icon('bag')+'</a></div></div></header>';
$('shop-top').innerHTML=$('mirror-top').innerHTML=header;
$('to-top').onclick=()=>window.scrollTo(0,0);
function closeMenus(keep){
 document.querySelectorAll('.sitehead details[open]').forEach(d=>{if(d!==keep)d.open=false});
}
document.addEventListener('click',e=>{
 const act=e.target.closest('[data-act]');
 closeMenus(e.target.closest('summary')?.parentElement);
 if(!act)return;
 if(theme!=='bijoux')navigate('bijoux');
 window.scrollTo(0,0);window.galleryAction(act.dataset.act,act.dataset.value);
});
const campaign={
 'nouvel-an':[
  [1,'香槟之夜','E21','Ailes de Papillon','Découvrir les boucles d’oreilles'],
  [2,'珍珠微光','B10 · E39','Éclat de Perle','Découvrir la collection'],
  [3,'新年初雪','E39','Première neige','Découvrir les boucles d’oreilles'],
  [4,'巴黎红笺','E35','Paris en rouge','Découvrir les boucles d’oreilles']
 ],
 soldes:[
  [3,'雪中珠光','E39','Reflet doré','Découvrir la sélection'],
  [5,'深青羊绒','R18 · R20','L’or en hiver','Découvrir les bagues'],
  [6,'霜面银镜','B13','Rosée sur argent','Découvrir le bracelet']
 ]
};
const suggestions={
 'nouvel-an':['Les premiers éclats','Minuit à Paris','Une année en lumière','Le premier bijou','Un vœu en or'],
 soldes:['Les bijoux de l’hiver','Éclats de janvier','Les derniers trésors','L’hiver en lumière','Les favoris de saison']
};
const themes=Object.keys(campaign);
const label = key=>key==='nouvel-an'?'元旦':'冬促';
const letter=i=>'ABCD'[i];
const name=(key,i)=>letter(i)+' · '+campaign[key][i][1];
const storeKey='lian-janvier-v2';
const defaultDesign=()=>({promoColor:'#8b2635',bgColor:'default',hero:{}});
const POS_NAMES={'left-top':'左上','center-top':'中上','right-top':'右上','left-center':'左中','center-center':'正中','right-center':'右中','left-bottom':'左下','center-bottom':'中下','right-bottom':'右下'};
let state={selected:{},positions:{},edits:{},notes:'',design:defaultDesign()},stored=true;
try {
 const raw=JSON.parse(localStorage.getItem(storeKey));
 if(raw&&raw.selected&&raw.edits&&raw.positions){
  state=raw;
  if(!state.design||typeof state.design!=='object')state.design=defaultDesign();
  if(!state.design.promoColor)state.design.promoColor='#8b2635';
  if(!state.design.bgColor)state.design.bgColor='default';
  if(!state.design.hero||typeof state.design.hero!=='object')state.design.hero={};
 }
}catch(e){stored=false}
function applyGlobalPromoColor(hex){
 const c=/^#[0-9a-fA-F]{6}$/.test(String(hex||''))?hex:'#8b2635';
 const rs=document.documentElement.style;
 rs.setProperty('--jg-promo',c);
 rs.setProperty('--jg-promo-soft',`color-mix(in srgb, ${c} 10%, #ffffff)`);
 rs.setProperty('--jg-promo-border',`color-mix(in srgb, ${c} 30%, #ffffff)`);
 rs.setProperty('--jg-promo-deep',`color-mix(in srgb, ${c} 82%, #000000)`);
}
applyGlobalPromoColor(state.design.promoColor);
function save(){
 try{localStorage.setItem(storeKey,JSON.stringify(state));}
 catch(e){stored=false}
 if(!stored)$('editor').querySelector('.note').textContent='此浏览器限制了本地保存。离开前请复制选稿结果。';
}
let theme='bijoux', pos=0, plain=false, manualDevice=false, flashTimer;
const media=matchMedia('(max-width: 760px)');
let mobile=media.matches;
const frame=$('frame'), hero=$('hero'), form=$('fields'), result=$('result');
const current=()=>campaign[theme][pos];
const has=key=>Number.isInteger(state.selected[key])&&!!campaign[key][state.selected[key]];
const fields=['tag','headline','sub','deal','cta','note'];
const copy=(key,i,defaults=false)=>{
 const deal=key==='soldes';
 const base={
  tag:deal?'Soldes d’hiver':'Nouvel An',
  headline:campaign[key][i][3],
  sub:deal?'Remise automatique au panier · Du 6 janv. au 9 fév.':'',
  deal:deal?'Jusqu’à −60 %':'',
  cta:campaign[key][i][4],
  note:''
 };
 return {...base,...(!defaults&&state.edits[key+i]||{})};
};
function updateMirrorDelivery(key){
 const el=$('mirror-top').querySelector('.delivery');
 if(!el)return;
 el.innerHTML=key==='soldes'
  ?'<span>✦</span> Soldes d’hiver · Jusqu’à −60 % · Remise automatique au panier'
  :'<span>✦</span> Bonne année 2027 · Expédié depuis Paris (24–48h) · Livraison offerte dès 89 €';
}
const pic=(id,m)=>'assets/'+id+(m?'-m':'-pc')+'.webp';
const flash=msg=>{clearTimeout(flashTimer);$('flash').textContent=msg;flashTimer=setTimeout(()=>$('flash').textContent='',2000)};
const active=(el,on)=>el.setAttribute('aria-pressed',String(on));
function count(){
 $('total').textContent=themes.filter(has).length+'/2';
}
function updateChoice(){
 count();
 if(theme==='bijoux')return;
 const chosen=state.selected[theme]===pos;
 active($('choose'),chosen);
 $('choose').querySelector('span').textContent=chosen?'已选此款':'选定此款';
 $('choose').title=chosen?'点击取消此款':'选定此款';
 $('reels').querySelectorAll('button').forEach((b,i)=>{
  b.setAttribute('aria-current',String(i===pos));
  const added=state.selected[theme]===i;
  b.querySelector('.marked').hidden=!added;
  b.setAttribute('aria-label',name(theme,i)+(added?'，已选定':''));
 });
}
function fitText(){
 if(theme==='bijoux'||plain||!frame.clientWidth)return;
 const title=$('headline'), w=frame.clientWidth;
 hero.classList.remove('extended');title.style.fontSize='';
 const limit=mobile?0.115:0.078;
 let s=mobile?8.7:5.15;
 while(title.offsetHeight>limit*w && s>(mobile?6.6:4.35)){
  s-=.2;title.style.fontSize=s+'cqw';
 }
 const h=$('typeset').offsetHeight/w;
 if(mobile&&current()[0]!==2&&h>({1:.264,3:.382,4:.394,5:.355,6:.346}[current()[0]]))hero.classList.add('extended');
 if(!mobile&&h>.36){
  title.style.fontSize='3.9cqw';
 }
}
function typeset(){
 const values=copy(theme,pos),asset=current();
 $('typeset').hidden=plain;hero.classList.toggle('plain',plain);
 active($('toggle-copy'),plain);
 $('toggle-copy').querySelector('span').textContent=plain?'显示文案':'隐藏文案';
 $('overline').textContent=values.tag.trim();
 const title=$('headline'), text=values.headline.trim();
 const cut=text.indexOf(' ');
 title.textContent=cut<0?text:text.slice(0,cut+1);
 if(cut>0){const i=document.createElement('i');i.textContent=text.slice(cut+1);title.append(i)}
 $('lede').textContent=values.sub.trim();
 $('discount').textContent=theme==='soldes'?values.deal.trim():'';
 $('cta').textContent=values.cta.trim();
 const sku=asset[2];
 $('cta').href=window.CATALOG.find(p=>p.sku===sku)?.url || official+(asset[0]===5?'/collections/bague':'/collections/eclat-de-perle');
 fitText();
}
function updatePhoto(){
 frame.classList.toggle('mobile',mobile);
 document.querySelectorAll('#devices button').forEach(b=>active(b,b.dataset.size===(mobile?'m':'pc')));
 const [id,title,sku]=current();
 hero.dataset.photo=id;
 $('hero-pic').src=pic(id,mobile);$('hero-pic').alt='LIÁN · '+sku+' — '+current()[3];
 typeset();
}
const templates=document.createElement('select');
templates.setAttribute('aria-label','切换标题参考');
const group=document.createElement('label');group.append('标题参考',templates);form.prepend(group);
const dealSelect=document.createElement('select');
dealSelect.setAttribute('aria-label','切换合规折扣文案');
[
 ['','选择折扣文案参考…'],
 ['Jusqu’à −60 %','Jusqu’à −60 %（按吊牌原价直标 · 默认）'],
 ['Jusqu’à −50 %','Jusqu’à −50 %（按圣诞 85 折 30 天基准保守标）'],
 ['Sélection d’archives · Prix doux','Sélection d’archives · Prix doux（无百分比）'],
 ['À partir de 47,40 € au panier','À partir de 47,40 € au panier（一口价起）'],
 ['__EMPTY__','留空（仅显主副标题）']
].forEach(([v,l])=>dealSelect.append(new Option(l,v)));
const dealPresetLabel=document.createElement('label');dealPresetLabel.id='deal-preset-field';dealPresetLabel.append('合规折扣参考',dealSelect);
$('deal-field').after(dealPresetLabel);
function loadEditor(){
 $('ed-name').textContent=label(theme)+' '+name(theme,pos);
 $('deal-field').hidden=theme!=='soldes';
 $('deal-preset-field').hidden=theme!=='soldes';
 $('compliance-tip').hidden=theme!=='soldes';
 templates.replaceChildren(new Option('选择其他标题…',''),...[current()[3],...suggestions[theme]].map(title=>new Option(title,title)));
 dealSelect.value='';
 const data=copy(theme,pos);
 fields.forEach(f=>form.elements[f].value=data[f]);
}
function render(){
 const asset=current();
 $('des-name').textContent=name(theme,pos);
 $('des-sku').textContent=asset[2];
 const bm=window.BANNER_META?.[String(asset[0])];
 const chip=$('des-stock'), noteEl=$('banner-note');
 if(bm){
  chip.hidden=false;
  chip.className='stock-chip '+bm.level;
  chip.textContent=bm.badge;
  noteEl.hidden=false;
  noteEl.textContent='库存提醒：'+bm.note;
 }else{
  chip.hidden=true;
  noteEl.hidden=true;
 }
 updateMirrorDelivery(theme);
 $('reels').innerHTML=campaign[theme].map(([id,title],i)=>'<button data-pos="'+i+'"><img src="'+pic(id,false)+'" alt=""><b>'+letter(i)+'</b><span class="short">'+title+'</span><span class="marked" hidden>'+icon('tick')+'</span></button>').join('');
 loadEditor();updatePhoto();updateChoice();
}
function editing(open){
 $('editor').hidden=!open;$('edit').setAttribute('aria-expanded',String(open));
 $('workspace').classList.toggle('editing',open);
 if(open&&plain){plain=false;typeset()}
 if(innerWidth<=910&&theme!=='bijoux')requestAnimationFrame(()=>{
  if(open)$('editor').scrollIntoView({block:'start'});else window.scrollTo(0,0);
 });
}
function route(){
 const hash=location.hash.slice(1);
 theme=themes.includes(hash)?hash:(hash==='ambiance'?'ambiance':'bijoux');
 $('listing').hidden=theme!=='bijoux';
 $('studio').hidden=!themes.includes(theme);
 $('ambiance').hidden=theme!=='ambiance';
 document.querySelectorAll('#tabs a').forEach(a=>{if(a.dataset.tab===theme)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(result.open)result.close();
 document.querySelectorAll('#gallery dialog[open]').forEach(d=>d.close());
 closeMenus();editing(false);count();
 if(themes.includes(theme)){
  pos=state.positions[theme]||0;
  if(!campaign[theme][pos])pos=0;
  render();
 }else if(theme==='ambiance'&&typeof window.renderAmbiance==='function'){
  window.renderAmbiance();
 }
 window.scrollTo(0,0);
}
function navigate(next){
 if(location.hash!=='#'+next)history.pushState(null,'','#'+next);
 route();
}
window.addEventListener('hashchange',route);
$('tabs').onclick=e=>{const b=e.target.closest('a');if(b){e.preventDefault();navigate(b.dataset.tab)}};
function move(i){
 const len=campaign[theme].length;pos=(i+len)%len;
 state.positions[theme]=pos;save();render();
}
$('left').onclick=()=>move(pos-1);$('right').onclick=()=>move(pos+1);
$('reels').onclick=e=>{const b=e.target.closest('button');if(b)move(+b.dataset.pos)};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeMenus();if(!result.open&&!$('editor').hidden)editing(false)}
 if(theme==='bijoux'||result.open||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(pos+(e.key==='ArrowRight'?1:-1))}
});
let start;
hero.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
hero.addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;start=null;
 if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.3)){if(e.cancelable)e.preventDefault();move(pos+(dx<0?1:-1))}
});
$('devices').onclick=e=>{const b=e.target.closest('button');if(!b)return;manualDevice=true;mobile=b.dataset.size==='m';updatePhoto()};
media.addEventListener('change',e=>{if(!manualDevice){mobile=e.matches;if(theme!=='bijoux')updatePhoto()}});
$('toggle-copy').onclick=()=>{plain=!plain;typeset()};
$('choose').onclick=()=>{
 const picked=pos!==state.selected[theme];
 state.selected[theme]=picked?pos:null;save();updateChoice();
 flash(picked?'已选定 '+label(theme)+' '+name(theme,pos):'已取消选择');
};
$('edit').onclick=()=>editing($('editor').hidden);
$('done').onclick=$('apply').onclick=()=>editing(false);
form.onsubmit=e=>{e.preventDefault();editing(false)};
function updateFields(){
 const data=Object.fromEntries(fields.map(f=>[f,form.elements[f].value]));
 state.edits[theme+pos]=data;plain=false;save();typeset();
}
form.oninput=e=>{if(e.target!==templates&&e.target!==dealSelect)updateFields()};
templates.onchange=()=>{if(templates.value){form.elements.headline.value=templates.value;updateFields()}};
dealSelect.onchange=()=>{
 if(!dealSelect.value)return;
 form.elements.deal.value=dealSelect.value==='__EMPTY__'?'':dealSelect.value;
 updateFields();
};
$('reset').onclick=()=>{
 const note=form.elements.note.value;
 state.edits[theme+pos]={note};save();loadEditor();plain=false;typeset();
};


const columnNames={tag:'小标',headline:'标题',sub:'副标题',deal:'折扣',cta:'按钮',note:'修改意见'};
function feedback(){
 const lines=['LIÁN Bijoux Paris · 一月选稿'];
 for(const key of themes){
  const index=state.selected[key];
  lines.push('');
  if(!has(key)){lines.push(label(key)+' · 待选');continue}
  const info=copy(key,index);
  lines.push(label(key)+' '+name(key,index)+' / '+campaign[key][index][2]+'（电脑端和手机端）');
  fields.forEach(f=>{
   if(f==='deal'&&key!=='soldes')return;
   const val=info[f].trim();
   if(val||copy(key,index,true)[f])lines.push(columnNames[f]+'　'+(val||'留空'));
  });
  const hs=janvierApi.getHeroStyle(key,index);
  if(hs.pos!=='left-center'||hs.textColor!=='auto'||hs.scrim){
   lines.push('排版与字色　位置：'+(POS_NAMES[hs.pos]||hs.pos)+' · 字色：'+(hs.textColor==='auto'?'默认自动':hs.textColor)+(hs.scrim?' · 柔和衬底':''));
  }
 }
 const bgLabel=state.design.bgColor==='default'?'默认暖白':state.design.bgColor;
 const promoLabel=state.design.promoColor;
 if(state.notes.trim())lines.push('','其他意见　'+state.notes.trim());
 lines.push('','整站视觉氛围　元旦纯正价版（12/31–01/05）+ 冬促氛围版（01/06 08:00 CET 起，右上角 SOLDES 标、吊牌价划线 + 现价与 −60%/−40%/−20% 徽章、按档位切换） · 背景色：'+bgLabel+' · 促销色：'+promoLabel);
 return lines.join('\n');
}
function showResults(){
 $('choices').replaceChildren();
 for(const key of themes){
  const index=state.selected[key], picked=has(key);
  const line=document.createElement('div');
  line.className='choice'+(picked?'':' blank');
  if(picked){
   const img=document.createElement('img');img.alt='';img.src=pic(campaign[key][index][0],false);line.append(img);
  }
  const desc=document.createElement('div'), title=document.createElement('strong'), sub=document.createElement('p');
  title.textContent=label(key)+(picked?' '+name(key,index):' · 待选');
  sub.textContent=picked?copy(key,index).headline:'';
  desc.append(title,sub);
  const edit=document.createElement('button');
  edit.textContent=picked?'查看':'去选稿';
  edit.onclick=()=>{result.close();if(picked)state.positions[key]=index;navigate(key)};
  line.append(desc,edit);$('choices').append(line);
 }
 const bgLabel=state.design.bgColor==='default'?'默认暖白':state.design.bgColor;
 const promoLabel=state.design.promoColor;
 $('ambiance-summary').innerHTML='<strong>整站视觉氛围：</strong>元旦纯正价版（12/31–01/05）+ 冬促氛围版（01/06 08:00 CET 起）· 背景色 '+bgLabel+' · 促销色 '+promoLabel;
 $('notes').value=state.notes;
 $('manual').hidden=true;
 $('copyhint').textContent=stored?'选稿只保存在当前浏览器。复制后粘贴到微信，即可发给设计师。':'此浏览器限制了本地保存，请在离开前复制反馈。';
 $('copy-result').innerHTML=icon('copy')+'复制选稿结果';
 result.showModal();result.scrollTop=0;
}
$('show-result').onclick=showResults;
$('dismiss').onclick=()=>result.close();
result.addEventListener('click',e=>{
 if(e.target!==result)return;
 const b=result.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)result.close();
});
$('notes').oninput=()=>{
 state.notes=$('notes').value;save();
 $('copy-result').innerHTML=icon('copy')+'复制选稿结果';
 if(!$('manual').hidden)$('copyText').value=feedback();
};
$('copy-result').onclick=async()=>{
 const text=feedback();
 let ok=false;
 try{await navigator.clipboard.writeText(text);ok=true}catch(e){
  $('copyText').value=text;$('manual').hidden=false;
  $('copyText').focus();$('copyText').select();$('copyText').setSelectionRange(0,text.length);
  try{ok=document.execCommand('copy')}catch(e){}
 }
 if(ok){
  $('manual').hidden=true;
  $('copy-result').innerHTML=icon('tick')+'已复制，可粘贴到微信';
 }else{
  $('copyhint').textContent='浏览器未允许直接写入剪贴板，请长按上方文字复制。';
 }
};
const getActiveIndex = key => {
 const list=campaign[key];
 const defaultIdx=key==='soldes'?2:0;
 if(Number.isInteger(state.positions[key])&&list[state.positions[key]])return state.positions[key];
 if(has(key))return state.selected[key];
 return defaultIdx;
};
const stockOf = photoId => window.BANNER_META?.[String(photoId)] || null;
const janvierApi={
 navigate,
 getActiveIndex,
 getActiveBanner(key){
  const list=campaign[key];
  const idx=getActiveIndex(key);
  const asset=list[idx];
  const values=copy(key,idx);
  const bm=stockOf(asset[0]);
  return {
   key,idx,total:list.length,
   letter:letter(idx),title:asset[1],
   photoId:asset[0],sku:asset[2],label:name(key,idx),
   tag:values.tag,headline:values.headline,sub:values.sub,deal:values.deal,cta:values.cta,
   isSelected:state.selected[key]===idx,
   stockBadge:bm?.badge||'',stockLevel:bm?.level||'',stockNote:bm?.note||''
  };
 },
 getBanners(key){
  const activeIdx=getActiveIndex(key);
  return campaign[key].map((asset,idx)=>{
   const bm=stockOf(asset[0]);
   return {
    key,idx,letter:letter(idx),title:asset[1],label:name(key,idx),
    photoId:asset[0],sku:asset[2],thumb:pic(asset[0],false),
    isActive:idx===activeIdx,
    isSelected:state.selected[key]===idx,
    stockBadge:bm?.badge||'',stockLevel:bm?.level||'',stockNote:bm?.note||''
   };
  });
 },
 setBannerPos(key,idx){
  const list=campaign[key];
  if(!list)return;
  const normIdx=((idx%list.length)+list.length)%list.length;
  state.positions[key]=normIdx;save();
 },
 toggleSelectBanner(key,idx){
  const list=campaign[key];
  if(!list||!list[idx])return false;
  const picked=state.selected[key]!==idx;
  state.selected[key]=picked?idx:null;
  state.positions[key]=idx;
  save();count();
  flash(picked?'已选定 '+label(key)+' '+name(key,idx):'已取消选择');
  return picked;
 },
 openEditorFor(key,idx){
  const list=campaign[key];
  if(!list||!list[idx])return;
  state.positions[key]=idx;save();
  navigate(key);
  editing(true);
 },
 getDesign(){
  return state.design;
 },
 setDesign(patch){
  if(!patch||typeof patch!=='object')return;
  state.design={...state.design,...patch};
  applyGlobalPromoColor(state.design.promoColor);
  save();
 },
 getHeroStyle(key,idx){
  return {pos:'left-center',textColor:'auto',scrim:false,...(state.design.hero[key+idx]||{})};
 },
 setHeroStyle(key,idx,patch){
  if(!patch||typeof patch!=='object')return;
  const k=key+idx;
  state.design.hero[k]={...this.getHeroStyle(key,idx),...patch};
  save();
 },
 resetDesign(key,idx){
  state.design.promoColor='#8b2635';
  state.design.bgColor='default';
  delete state.design.hero[key+idx];
  applyGlobalPromoColor('#8b2635');
  save();
 }
};
window.JANVIER_STATE=janvierApi;
route();
new ResizeObserver(()=>fitText()).observe(frame);
document.fonts.ready.then(fitText);
document.fonts.addEventListener('loadingdone',fitText);
})();
