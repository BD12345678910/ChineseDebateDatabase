'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 save:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4Z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.5',
 close:'m5 5 14 14M19 5 5 19',down:'m6 9 6 6 6-6',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',
 layers:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
 exchange:'M3 7h17l-4-4m5 14H4l4 4',download:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
 全部:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7Z',
 社会:'M15 21v-3a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v3M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm4-3a3.5 3.5 0 0 1 0 7m2 3q4 1 4 7',
 教育:'m2 9 10-5 10 5-10 5Zm4 3v5q6 5 12 0v-5m4-3v8',
 文化:'M12 6q-4-3-10-1v14q5-2 10 1 5-3 10-1V5q-6-2-10 1Zm0 0v14',
 科技:'M5 5h14v14H5ZM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
 经济:'M3 21V3m0 18h18M7 16l4-5 3 2 6-8m-5 0h5v5',
 情感:'M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z',
 人生:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 8l-2 6-6 2 2-6Z',
 其他:'M5 12h.1m7 0h.1m7 0h.1'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
if(!window.catalog){$('results').textContent='索引未加载。请确认 data/index.js 与网页一起解压。';throw Error('Index unavailable')}
const {stats,motions}=window.catalog;
const tabs={home:'中文辩论资料库',pairs:'换边对读',saved:'我的收藏'};
const cats=['全部','社会','教育','科技','情感','文化','经济','人生','其他'];
const fmt=n=>n.toLocaleString('en-US');
const groups=new Map(),matches=new Map(),pairs=new Map();
const fold=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');
const terms=s=>s.trim().split(/\s+/).map(fold).filter(Boolean);
const ai=['人工智能','chatgpt','aigc','生成式ai'];
function keys(q){
 if(q==='ai')return [...ai,'ai'];
 if(q==='人工智能')return ai;
 const aliases={网暴:'网络暴力',北大:'北京大学',港大:'香港大学',人大:'中国人民大学'};
 return Object.hasOwn(aliases,q)?[q,aliases[q]]:[q];
}
for(const g of motions){
 g.id=Math.min(...g.matches.map(m=>m.id));g.words=g.variants.map(fold);
 for(const m of g.matches){
  matches.set(m.id,m);groups.set(m.id,g);m.words=fold(m.pro)+'|'+fold(m.con);
 }
 for(const [a,b] of g.pairs){pairs.set(a,[a,b]);pairs.set(b,[a,b])}
}
const STORE='bianlu.saved.v1';
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem(STORE)||'[]').filter(id=>groups.has(id)))}catch{}
let timer,tab='home',tag='全部',page=1,version=0,composing=false;
const perPage=12;
function notify(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function updateN(){$('savedN').textContent=saved.size?' '+saved.size:''}
function fav(id){
 const yes=saved.has(id),label=yes?'取消收藏':'收藏辩题';
 return `<button class="fav ${yes?'active':''}" aria-pressed="${yes}" aria-label="${label}" title="${label}" data-save="${id}">${icon('save')}</button>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-save]');if(!b)return;
 const id=+b.dataset.save;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem(STORE,JSON.stringify([...saved]));notify(saved.has(id)?'已收藏辩题':'已取消收藏')}catch{notify('仅在本次浏览中保存')}
 updateN();
 if(!$('detail').hidden || tab!=='saved')b.outerHTML=fav(id);
 else renderList();
});
function uri(changes){
 const p=new URLSearchParams(location.hash.slice(1)||'home');
 for(const [k,v] of Object.entries(changes))if(v)p.set(k,v);else p.delete(k);
 return '#'+p.toString().replace(/^(home|saved|pairs)=(&|$)/,'$1$2')
}
function href(id,compare=false){return uri({id,compare:compare?'1':'',team:'',part:''})}
function sync(){
 const state=uri({q:$('q').value.trim(),tag:tag==='全部'?'':tag,stage:$('stage').value,sort:$('sort').value==='many'?'':$('sort').value,p:page===1?'':page});
 if(state!==location.hash)history.replaceState(null,'',state)
}
function search(){
 const t=terms($('q').value).map(keys),stage=$('stage').value,out=[];
 for(const g of motions){
  if(tab==='saved'&&!saved.has(g.id)||tab==='pairs'&&!g.pairs.length)continue;
  const rest=t.filter(opts=>!opts.some(q=>g.words.some(s=>s.includes(q))));
  let ms=g.matches.filter(m=>(!stage||m.groups.includes(stage))&&rest.every(opts=>opts.some(q=>m.words.includes(q))));
  if(tab==='pairs')ms=ms.filter(m=>pairs.has(m.id));
  if(!ms.length)continue;
  const ps=g.pairs.filter(p=>p.some(id=>ms.some(m=>m.id===id)));
  out.push({g,ms,ps,n:tab==='pairs'?ps.length:ms.length,score:rest.length});
 }
 const order=$('sort').value;
 return out.sort((a,b)=>a.score-b.score||(order==='many'?b.n-a.n:(order==='short'?1:-1)*(a.g.title.length-b.g.title.length))||a.g.id-b.g.id)
}
function highlight(s,query){
 const parts=query.filter(t=>t.length).map(t=>t.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'));
 if(!parts.length)return esc(s);
 return s.split(new RegExp('('+parts.join('|')+')','ig')).map((w,i)=>i%2?'<mark>'+esc(w)+'</mark>':esc(w)).join('')
}
function renderList(){
 const all=search(),list=all.filter(x=>tag==='全部'||x.g.tags.includes(tag));
 const last=Math.max(1,Math.ceil(list.length/perPage));
 page=Math.max(1,Math.min(page,last));sync();
 $('clear').hidden=!$('q').value;
 $('tags').innerHTML=cats.map(t=>{
  const n=t==='全部'?all.length:all.filter(x=>x.g.tags.includes(t)).length;
  return `<button data-tag="${t}" aria-pressed="${tag===t}">${icon(t)}${t}<span>${n}</span></button>`
 }).join('');
 const q=$('q').value.trim();
 $('count').innerHTML=`${q?'检索结果':tag!=='全部'?tag+'辩题':tab==='saved'?'已收藏':tab==='pairs'?'可对读辩题':'全部辩题'} <small>${list.length} 道</small>`;
 $('results').innerHTML=list.slice((page-1)*perPage,page*perPage).map(({g,ms,ps,n})=>{
  const m=ms[0],pair=tab==='pairs',show=q.split(/\s+/);
  return `<article class="result"><a href="${href(m.id,pair)}" class="row"><div><h3>${highlight(g.title,show)}</h3><div class="meta"><span class="tag">${g.tags[0]}</span><span class="teams">${highlight(m.pro,show)} <em>vs</em> ${highlight(m.con,show)}${ms.length>1&&!pair?' 等':''}</span>${ps.length&&!pair?'<span class="badge">换边</span>':''}</div></div>
  <span class="amount">${n} ${pair?'组':'场'}${icon('right')}</span></a>${fav(g.id)}</article>`
 }).join('')||`<div class="empty">${icon(tab==='saved'&&!saved.size?'save':'search')}<h3>${tab==='saved'&&!saved.size?'还没有收藏辩题':'没有符合条件的辩题'}</h3><p>${tab==='saved'&&!saved.size?'点击辩题旁的书签，把想读的场次留在这里。':'试试更短的关键词，或清除筛选条件。'}</p><a href="#${tab==='saved'&&!saved.size?'home':tab}" class="link">${tab==='saved'&&!saved.size?'浏览辩题':'清除筛选'}</a></div>`;
 $('pages').innerHTML=last===1?'':[1,...Array.from({length:last-2},(_,i)=>i+2).filter(n=>Math.abs(n-page)<=2),last].map((n,i,a)=>(i&&n>a[i-1]+1?'<span>…</span>':'')+`<button data-page="${n}" aria-current="${n===page?'page':'false'}">${n}</button>`).join('');
}
function filter(){page=1;renderList()}
$('tags').onclick=e=>{const t=e.target.closest('[data-tag]');if(t){tag=t.dataset.tag;filter()}};
$('pages').onclick=e=>{if(e.target.dataset.page){page=+e.target.dataset.page;renderList();$('list').scrollIntoView()}};
$('q').oncompositionstart=()=>composing=true;
$('q').oncompositionend=()=>{composing=false;filter()};
$('q').oninput=()=>{if(!composing)filter()};
$('stage').onchange=$('sort').onchange=filter;
$('clear').onclick=()=>{$('q').value='';filter();$('q').focus()};
$('search').onsubmit=e=>{e.preventDefault();filter();$('list').scrollIntoView()};
$('quick').onclick=e=>{if(e.target.dataset.q){$('q').value=e.target.dataset.q;tag='全部';$('stage').value='';filter()}};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('browse').hidden&&!$('info').open&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();$('q').focus()}});
$('about').onclick=()=>$('info').showModal();
$('quality').textContent=`本地整理的 ${fmt(stats.source)} 场比赛中，${stats.excluded} 场缺少可靠辩题，暂未收录。共展示 ${fmt(stats.matches)} 场比赛，按标点、空格及二选一写法归并为 ${stats.motions} 组辩题。同一辩题可属于多个主题。`;
function collection(params){
 $('heading').textContent=tabs[tab];document.title=tabs[tab]+' · 辩录';
 $('stats').innerHTML=tab==='home'?`<strong>${stats.motions}</strong> 道辩题 <b></b> <strong>${fmt(stats.matches)}</strong> 场比赛 <b></b> <strong>${stats.pairs}</strong> 组换边对读`:tab==='pairs'?`同一对阵，交换立场。对照 ${stats.pairs} 组比赛中的一辩立论。`:'在此浏览器中保存的辩题，随时回来继续读。';
 $('q').value=params.get('q')||'';
 tag=cats.includes(params.get('tag'))?params.get('tag'):'全部';
 page=Number.parseInt(params.get('p'),10)||1;
 $('stage').value=params.get('stage')||'';if(!$('stage').value)$('stage').value='';
 $('sort').value=params.get('sort')||'many';if(!$('sort').value)$('sort').value='many';
 $('quick').innerHTML=tab==='saved'?'':'<span>试试</span>'+ (tab==='pairs'?['ChatGPT','原生家庭','优绩主义','松弛感']:['人工智能','原生家庭','教育公平','网络暴力']).map(s=>`<button data-q="${s}">${s}</button>`).join('');
 renderList();
}
