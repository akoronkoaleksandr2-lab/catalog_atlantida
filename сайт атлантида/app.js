(()=>{
const $=id=>document.getElementById(id);
const el=(h)=>h.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ── чтение настроек и каталога ── */
const cfg={};
if(!window.SETTINGS||!window.CATALOG){$('list').innerHTML='<div class="none box"><p>Каталог не загрузился. Проверьте файл catalog.js: значки ` в начале и в конце блоков должны быть на месте.</p></div>';return}
window.SETTINGS.split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)cfg[l.slice(0,i).trim().toLowerCase()]=l.slice(i+1).trim()});
let phone=(cfg.whatsapp||'').replace(/\D/g,'');
if(phone.length===11&&phone[0]==='8')phone='7'+phone.slice(1);
function parsePrice(s){
 s=s.replace(/[\s₸]/g,'');
 if(/^\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'');
 const n=parseFloat(s.replace(',','.'));
 return n>0?Math.round(n):null;
}
const cats=[],items=[];
window.CATALOG.split('\n').map(s=>s.trim()).filter(Boolean).forEach(line=>{
 if(line[0]==='#'){cats.push({name:line.slice(1).trim(),items:[]});return}
 if(!cats.length)cats.push({name:'Каталог',items:[]});
 const [name,...rest]=line.split('|').map(s=>s.trim());
 const p={name,desc:'',unit:'уп',photo:null,card:false,price:null,cat:cats.length-1};
 rest.forEach(t=>{const l=t.toLowerCase();
  if(l.startsWith('цена'))p.price=parsePrice(t.slice(t.indexOf(':')+1));
  else if(l==='за кг')p.unit='кг';
  else if(l==='за уп')p.unit='уп';
  else if(l.startsWith('фото ')){p.photo=t.slice(5).trim();p.card=true}
  else if(l==='карточка')p.card=true;
  else if(t)p.desc=t});
 p.id=cats[p.cat].name+'|'+p.name+'|'+p.desc;
 p.full=p.desc?p.name+', '+p.desc:p.name;
 items.push(p);cats[p.cat].items.push(p);
});
const byId=new Map(items.map(p=>[p.id,p]));

const num=n=>n.toLocaleString('ru-RU');
const plural=(n,a,b,c)=>{const m=n%100,d=n%10;return m>10&&m<15?c:d===1?a:d>1&&d<5?b:c};
const pos=n=>plural(n,'позиция','позиции','позиций');
const priceText=p=>p.price?num(p.price)+' ₸'+(p.unit==='кг'?' / кг':''):'уточнить';
const tag=p=>`<span class="tag">${p.price?num(p.price)+' ₸'+(p.unit==='кг'?' <small>/ кг</small>':''):'уточнить'}</span>`;

$('sItems').textContent=items.length;$('sItemsL').textContent=pos(items.length);
$('sCats').textContent=cats.length;$('sCatsL').textContent=plural(cats.length,'раздел','раздела','разделов');
$('demo').hidden=(cfg['демо']||'').toLowerCase()!=='да';

/* ── каталог ── */
const fishLine='<svg viewBox="0 0 130 66"><path d="M8 33C25 8 70 4 98 33 70 62 25 58 8 33zm90 0 26-20c-6 13-6 27 0 40z"/><circle cx="30" cy="28" r="3"/><path d="M44 17c8 10 8 22 0 32"/></svg>';
const noPhoto=`<div class="ph empty">${fishLine}<span>фото скоро</span></div>`;
/* если файла фото нет или в имени опечатка — показываем заглушку */
$('list').addEventListener('error',e=>{const box=e.target.closest('.ph');if(box)box.outerHTML=noPhoto},true);
const addBtn=p=>`<button class="add" type="button" data-add="${el(p.id)}" aria-label="Добавить в список: ${el(p.full)}">+</button>`;
const card=p=>`<article class="card" data-id="${el(p.id)}">
 ${p.photo?`<div class="ph"><img src="${el(p.photo)}" alt="${el(p.full)}" loading="lazy"></div>`:noPhoto}
 <div class="info"><h4>${el(p.name)}</h4><p>${el(p.desc)}</p><div class="buy">${tag(p)}${addBtn(p)}</div></div></article>`;
const row=p=>`<div class="row" data-id="${el(p.id)}"><span class="n">${el(p.full)}</span>${tag(p)}${addBtn(p)}</div>`;

let filter=-1,query='';
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const stem=w=>{const s=w.replace(/[аеиоуыэюяйь]{1,2}$/,'');return s.length>=3?s:w};
function render(){
 const words=norm(query).split(/[\s,.«»"]+/).filter(Boolean).map(stem);
 const hit=p=>{const h=norm(p.full+' '+cats[p.cat].name);return words.every(w=>h.includes(w))};
 let total=0,html='';
 const shown=cats.map((c,i)=>(filter<0||filter===i)?c.items.filter(hit):[]);
 shown.forEach((list,i)=>{
  if(!list.length)return;total+=list.length;
  const cards=list.filter(p=>p.card),rows=list.filter(p=>!p.card);
  const next=shown.findIndex((l,j)=>j>i&&l.length);
  html+=`<section class="cat" id="cat${i}"><div class="cat-head"><i>${String(i+1).padStart(2,'0')}</i><h3>${el(cats[i].name)}</h3><span>${list.length} ${pos(list.length)}</span></div>
  <div class="box">${cards.length?`<div class="grid">${cards.map(card).join('')}</div>`:''}
  ${rows.length?`<div class="more">${cards.length?'<h5>Другие позиции</h5>':''}<div class="rows">${rows.map(row).join('')}</div></div>`:''}</div>
  <div class="jump"><button class="btn" type="button" data-go="catalog">↑ К поиску и разделам</button>${next>=0?`<button class="btn" type="button" data-go="cat${next}">${el(cats[next].name)} →</button>`:''}</div></section>`;
 });
 $('list').innerHTML=html;
 $('none').hidden=total>0;
 $('found').textContent=`${total} ${pos(total)}`;
 $('qx').hidden=!query;
 badges();
}
function chips(){
 $('chips').innerHTML=['Все',...cats.map(c=>c.name)].map((n,i)=>`<button class="chip" type="button" data-cat="${i-1}" aria-pressed="${filter===i-1}">${el(n)}</button>`).join('');
}

/* ── мой список ── */
let cart={};
Object.entries(store.get('atl-list')||{}).forEach(([k,v])=>{if(byId.has(k)&&v>0)cart[k]=v});
const stepOf=p=>p.unit==='кг'?0.5:1;
const qtyText=(p,q)=>num(q)+(p.unit==='кг'?' кг':' уп.');
const entries=()=>Object.entries(cart).map(([k,q])=>({p:byId.get(k),q}));
function sums(){
 let sum=0,unknown=0;
 entries().forEach(({p,q})=>p.price?sum+=Math.round(p.price*q):unknown++);
 return {sum,unknown};
}
function totalText(){
 const {sum,unknown}=sums();
 if(!sum)return 'уточнит продавец';
 return num(sum)+' ₸'+(unknown?` + ${unknown} без цены`:'');
}
function message(){
 const lines=entries().map(({p,q},i)=>`${i+1}. ${p.full} — ${qtyText(p,q)}`+(p.price?` × ${num(p.price)} ₸ = ${num(Math.round(p.price*q))} ₸`:' (цену уточнить)'));
 return `Здравствуйте! Хочу заказать:\n${lines.join('\n')}\n\nИтого: ${totalText()}\nПодтвердите, пожалуйста, наличие и сумму.`;
}
const wa=text=>`https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
function badges(){
 document.querySelectorAll('[data-add]').forEach(b=>{const p=byId.get(b.dataset.add),q=cart[p.id];
  b.innerHTML='+'+(q?`<b>${num(q)}</b>`:'')});
}
function drawCart(){
 const list=entries();
 $('count').textContent=list.length;
 $('items').innerHTML=list.length?list.map(({p,q})=>`<div class="item">
  <div class="top"><div><strong>${el(p.name)}</strong><small>${el(p.desc)}</small><small>${priceText(p)}</small></div>
  <button class="x" type="button" data-del="${el(p.id)}" aria-label="Удалить">×</button></div>
  <div class="bot"><div class="step"><button type="button" data-dec="${el(p.id)}" aria-label="Меньше">−</button><output>${qtyText(p,q)}</output><button type="button" data-inc="${el(p.id)}" aria-label="Больше">+</button></div>
  <b>${p.price?num(Math.round(p.price*q))+' ₸':''}</b></div></div>`).join('')
  :'<div class="blank">Список пока пуст.<br>Добавьте товары кнопкой «+».</div>';
 $('foot').hidden=!list.length;
 $('total').textContent=totalText();
 const notes=[];
 if(list.some(e=>e.p.unit==='кг'))notes.push('Весовые товары: точная сумма после взвешивания.');
 if(!phone)notes.push('Номер магазина ещё не указан: WhatsApp предложит выбрать получателя.');
 $('hint').textContent=notes.join(' ');
 $('send').href=wa(message());
}
function change(id,delta){
 const q=Math.round(((cart[id]||0)+delta)*10)/10;
 if(q>0)cart[id]=q;else delete cart[id];
 store.set('atl-list',cart);drawCart();badges();
}
let tt;
function toast(t){const n=$('toast');n.textContent=t;n.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>n.classList.remove('on'),1800)}

/* ── прайс PDF (собирается из того же каталога) ── */
async function makePDF(){
 try{await Promise.race([Promise.all([document.fonts.load('700 40px "Playfair Display"','Атлантида'),document.fonts.load('500 22px Manrope','Атлантида ₸')]),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 const W=1240,H=1754,M=90,S='Manrope, Inter, Arial, sans-serif',F='"Playfair Display", Georgia, serif';
 const pages=[];let x,y;
 const text=(t,px,py,font,color,align)=>{x.font=font;x.fillStyle=color;x.textAlign=align||'left';x.fillText(t,px,py)};
 function page(){const c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);pages.push(c);y=M}
 page();
 text('Атлантида',M,y+40,'700 56px '+F,'#145661');
 text('Прайс-лист от '+new Date().toLocaleDateString('ru-RU'),W-M,y+36,'600 22px '+S,'#5f7276','right');
 y+=82;
 if(!$('demo').hidden){text('Демоверсия: часть позиций добавлена для примера.',M,y,'500 20px '+S,'#8a6a20');y+=20}
 cats.forEach((c,i)=>{
  if(y+130>H-M)page();
  y+=52;text(String(i+1).padStart(2,'0')+'  '+c.name,M,y,'700 30px '+F,'#145661');
  x.fillStyle='#dccfb2';x.fillRect(M,y+12,W-2*M,2);y+=20;
  c.items.forEach(p=>{
   if(y+34>H-M)page();
   y+=33;const price=priceText(p);
   x.font='800 21px '+S;const pw=x.measureText(price).width;
   let n=p.full;x.font='500 21px '+S;const max=W-2*M-pw-40;
   if(x.measureText(n).width>max){while(x.measureText(n+'…').width>max)n=n.slice(0,-1);n+='…'}
   const nw=x.measureText(n).width;
   text(n,M,y,'500 21px '+S,'#17333a');
   x.fillStyle='#cdbf9f';for(let d=M+nw+12;d<W-M-pw-12;d+=10)x.fillRect(d,y-3,2,2);
   text(price,W-M,y,'800 21px '+S,'#3b2a08','right');
  });
 });
 pages.forEach((c,i)=>{x=c.getContext('2d');text(`${i+1} / ${pages.length}`,W/2,H-40,'500 18px '+S,'#5f7276','center')});

 const enc=new TextEncoder(),out=[],off=[];let len=0;
 const push=d=>{const b=typeof d==='string'?enc.encode(d):d;out.push(b);len+=b.length};
 const obj=(n,dict,stream)=>{off[n]=len;push(`${n} 0 obj\n${dict}`);if(stream){push('\nstream\n');push(stream);push('\nendstream')}push('\nendobj\n')};
 push('%PDF-1.4\n');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');
 obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 pages.forEach((c,i)=>{
  const n=3+i*3,jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.9).split(',')[1]),ch=>ch.charCodeAt(0));
  const draw=enc.encode('q 595 0 0 842 0 0 cm /Im0 Do Q');
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${n+1} 0 R/Resources<</XObject<</Im0 ${n+2} 0 R>>>>>>`);
  obj(n+1,`<</Length ${draw.length}>>`,draw);
  obj(n+2,`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg);
 });
 const xref=len,size=3+pages.length*3;
 push(`xref\n0 ${size}\n0000000000 65535 f \n`);
 for(let n=1;n<size;n++)push(String(off[n]).padStart(10,'0')+' 00000 n \n');
 push(`trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(out,{type:'application/pdf'}));a.download='Atlantida price.pdf';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

/* ── события ── */
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-add],[data-inc],[data-dec],[data-del],[data-cat],[data-go]');
 if(!t)return;const d=t.dataset;
 if(d.add){const p=byId.get(d.add);change(p.id,cart[p.id]?stepOf(p):1);toast('Добавлено: '+p.name)}
 else if(d.inc||d.dec){const id=d.inc||d.dec;change(id,stepOf(byId.get(id))*(d.inc?1:-1));
  const again=$('items').querySelector(`[data-${d.inc?'inc':'dec'}="${CSS.escape(id)}"]`);(again||$('close')).focus()}
 else if(d.del){change(d.del,-cart[d.del]);$('close').focus()}
 else if(d.cat!==undefined){filter=+d.cat;render();
  [...$('chips').children].forEach(c=>c.setAttribute('aria-pressed',c.dataset.cat===d.cat))}
 else if(d.go){e.preventDefault();$(d.go).scrollIntoView()}
});
$('q').addEventListener('input',e=>{query=e.target.value;render()});
$('qx').onclick=()=>{query=$('q').value='';render();$('q').focus()};
$('reset').onclick=()=>{query=$('q').value='';filter=-1;chips();render()};
$('pdf').onclick=()=>{toast('Готовлю прайс…');makePDF().catch(()=>toast('Не удалось создать PDF'))};
const drawer=$('drawer');
$('openList').onclick=()=>{drawCart();drawer.showModal()};
$('close').onclick=()=>drawer.close();
drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left)drawer.close()}});
$('clear').onclick=()=>{cart={};store.set('atl-list',cart);drawCart();badges();$('close').focus()};
$('copy').onclick=async()=>{const b=$('copy');let ok=true;
 try{await navigator.clipboard.writeText(message())}catch(e){const a=document.createElement('textarea');a.value=message();drawer.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}
 b.textContent=ok?'Скопировано ✓':'Не получилось';setTimeout(()=>b.textContent='Скопировать текст',1600)};
$('waTop').href=wa('Здравствуйте! Хочу узнать о вашей продукции.');

/* ── море и пауза ── */
const wave='M0 50q75-40 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0V130H0z';
const fish='<path d="M2 14C10 2 30 0 42 11L54 3c-3 7-3 15 0 22L42 17C30 28 10 26 2 14z"/>';
$('sea').innerHTML=['b',''].map(c=>`<svg class="wave ${c}" viewBox="0 0 1200 130" preserveAspectRatio="none"><path d="${wave}"/></svg>`).join('')+
 [[16,55,-5],[38,72,-40],[61,64,-22],[79,80,-60],[90,58,-33]].map(([top,dur,del])=>`<svg class="fish" viewBox="0 0 56 28" style="top:${top}%;animation-duration:${dur}s;animation-delay:${del}s"><g transform="translate(56 0) scale(-1 1)">${fish}</g></svg>`).join('');
let paused=store.get('atl-paused');
if(paused===null)paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion(){
 document.documentElement.classList.toggle('paused',paused);
 const label=paused?'Включить движение':'Пауза движения';
 $('motion').innerHTML=`<svg class="i" viewBox="0 0 24 24"><path d="${paused?'M8 5l11 7-11 7z':'M9 5v14M15 5v14'}"/></svg><span>${label}</span>`;
 $('motion').setAttribute('aria-label',label);
}
$('motion').onclick=()=>{paused=!paused;store.set('atl-paused',paused);motion()};

const hh=()=>document.documentElement.style.setProperty('--hh',document.querySelector('header').offsetHeight+'px');
new ResizeObserver(hh).observe(document.querySelector('header'));
motion();chips();render();drawCart();
})();
