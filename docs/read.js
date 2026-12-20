'use strict';
const pending=new Map();
window.readMatch=async(id,base64)=>{
 const task=pending.get(id); if(!task)return;
 try{
  const data=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
  const doc=await new Response(stream).json();
  if(doc.id!==id)throw Error('mismatch');
  task.resolve(doc)
 }catch(e){task.reject(e)}
};
function read(id){
 if(pending.has(id))return pending.get(id).promise;
 const task={},s=document.createElement('script');
 task.promise=new Promise((resolve,reject)=>{task.resolve=resolve;task.reject=reject});
 pending.set(id,task);
 s.src='data/matches/'+id+'.js';
 s.onerror=()=>task.reject(Error('missing'));
 document.head.append(s);
 task.promise.then(()=>{s.remove();if(pending.size>8)pending.delete(pending.keys().next().value)},()=>{s.remove();pending.delete(id)});
 return task.promise
}
const option=(value,text,sel)=>`<option value="${value}" ${sel?'selected':''}>${esc(text)}</option>`;
const paragraphs=b=>b.turns.map(([t,ps])=>`<div class="turn"><time>${esc(t)}</time><div>${ps.map(p=>`<p>${esc(p)}</p>`).join('')}</div></div>`).join('');
function compare(g,ids,docs,team){
 const names=[matches.get(ids[0]).pro,matches.get(ids[0]).con];
 const school=names[team];
 $('body').innerHTML=`<div class="comparetop">
 <div class="switch">${names.map((s,i)=>`<a href="${uri({team:i})}" class="${i===team?'on':''}">${esc(s)}</a>`).join('')}</div>
 <button class="button" id="hide">隐藏第二场，试着换边</button></div>
 <div class="duo">${docs.map((doc,i)=>{
  const side=matches.get(doc.id).pro===school?'正方':'反方';
  const parts=doc.blocks.filter(b=>b.side===side&&b.group==='立论');
  return `<article class="${side==='正方'?'pro':'con'}"><div class="between"><b>第${i?'二':'一'}场 · ${side}立论</b><a class="link" href="${href(doc.id)}">读全场 ↗</a></div>
   <div class="speech">${parts.map(paragraphs).join('')}</div>
   <div class="prompt" hidden>试着保留上一场的一个事实，为相反的立场辩护。哪个前提需要改变？</div></article>`
 }).join('')}</div>`;
 $('hide').onclick=()=>{
  const second=document.querySelector('.duo article:last-child');
  const hidden=second.querySelector('.speech').hidden=!second.querySelector('.speech').hidden;
  second.querySelector('.prompt').hidden=!hidden;
  $('hide').textContent=hidden?'揭晓第二场立论':'隐藏第二场，试着换边'
 }
}
function transcript(doc,m,params){
 const blocks=doc.blocks;
 const index=blocks.findIndex(b=>b.group===(params.get('stage')||'立论'));
 const start=index>=0?index:0;
 $('body').innerHTML=`<div class="reader"><div class="toc"><h3>比赛环节</h3>
 <div id="sections">${blocks.map((b,i)=>b.group==='主席'?'':`<button data-i="${i}">${esc(b.label)}<time>${esc(b.time)}</time></button>`).join('')}</div></div>
 <article class="text"><div class="find">${icon('search')}<input id="find" placeholder="查找本场发言" type="search" aria-label="查找本场发言"><span id="hits"></span><button id="prev" aria-label="上一处">${icon('left')}</button><button id="next" aria-label="下一处">${icon('right')}</button><button id="download" title="下载本场文字稿" aria-label="下载本场文字稿">${icon('download')}</button></div>
 <div id="passages"></div><button id="top" class="button">回到比赛环节 ↑</button></article></div>`;
 $('top').onclick=()=>$('sections').scrollIntoView();
 const ps=$('passages');
 let current=0,hits=[];
 function draw(q=''){
  ps.innerHTML=blocks.map((b,i)=>`<section id="b${i}" class="${b.side==='正方'?'pro':b.side==='反方'?'con':''}">
   <h3>${esc(b.label)}${b.side?'<small>'+esc(b.side==='正方'?m.pro:m.con)+'</small>':''}</h3>${paragraphs(b)}</section>`).join('');
  if(q)ps.querySelectorAll('p').forEach(p=>{if(p.textContent.toLowerCase().includes(q.toLowerCase()))p.innerHTML=highlight(p.textContent,[q])});
  hits=[...ps.querySelectorAll('mark')];current=0;move(0);
 }
 function move(step){
  $('prev').disabled=$('next').disabled=!hits.length;
  if(!hits.length){$('hits').textContent=$('find').value?'0 处':'';return}
  hits[current].classList.remove('current');
  current=(current+hits.length+step)%hits.length;
  const hit=hits[current];hit.classList.add('current');hit.scrollIntoView({block:'center'});
  $('hits').textContent=`${current+1}/${hits.length}`;
 }
 draw();
 $('sections').onclick=e=>{
  const button=e.target.closest('button');
  if(button)$('b'+button.dataset.i).scrollIntoView()
 };
 let delay;
 $('find').oninput=()=>{clearTimeout(delay);delay=setTimeout(()=>draw($('find').value.trim()),180)};
 $('find').onkeydown=e=>{if(e.key==='Enter')move(e.shiftKey?-1:1)};
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
 $('download').onclick=()=>{
  const content=[doc.title,`正方 · ${m.pro}　反方 · ${m.con}`,'机器转写，引用前请核对原视频。',...blocks.map(b=>b.label+'\n'+b.turns.map(([t,pp])=>t+'  '+pp.join('\n')).join('\n'))].join('\n\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}));
  a.download='辩录-'+doc.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 if(params.get('stage')&&index>=0)$('b'+start).scrollIntoView();
}
async function detail(m,params,revision){
 const g=groups.get(m.id),cmp=params.get('compare')&&pairs.get(m.id);
 const id=cmp?cmp[0]:m.id;
 const choices=cmp?g.pairs.map(p=>matches.get(p[0])):g.matches;
 const toggle=cmp?m.id:(pairs.get(m.id)||g.pairs[0]||[])[0];
 const back=uri({id:'',compare:'',team:'',part:''});
 document.title=g.title+' · 辩录';
 $('detail').innerHTML=`<div class="crumb"><a href="${back}">${icon('left')} 返回列表</a><span>${esc(g.tags.join(' / '))}　·　${g.matches.length} 场比赛</span></div>
 <div class="between"><h1>${esc(g.title)}</h1>${fav(g.id)}</div>
 <div class="selectrow"><label>${cmp?'选择对阵':'选择场次'} <select id="game" aria-label="切换比赛">${choices.map((v,i)=>option(v.id,(i+1)+'　'+(cmp?'':(v.round||'')+'　正方 ')+v.pro+(cmp?' ⇄ ':'　 /　反方 ')+v.con,v.id===id)).join('')}</select></label>
 ${toggle?`<a class="button" href="${href(toggle,!cmp)}">${icon('exchange')}${cmp?'返回全场':pairs.has(m.id)?'换边对读':'同题换边对读'}</a>`:''}</div>
 <p class="note">${cmp?'自动配对，换边指同一校队，参赛辩手可能不同。':'本场 #'+m.id+'　·　'+fmt(m.size)+' 字　·　'}机器转写与分段可能有误，引用前请核对原视频。</p>
 <div id="body">正在打开文字稿…</div>`;
 $('game').onchange=()=>location.hash=href(+$('game').value,!!cmp);
 try{
  const docs=await Promise.all((cmp||[id]).map(read));
  if(version!==revision)return;
  if(cmp)compare(g,cmp,docs,params.get('team')==='1'?1:0);
  else transcript(docs[0],m,params)
 }catch(err){
  console.error(err);
  if(version===revision)$('body').innerHTML='<p>无法打开本场文字稿。请使用新版浏览器，并检查 data/matches 文件夹是否完整。</p>'
 }
}
let lastList='',offset=0;
function route(){
 const params=new URLSearchParams(location.hash.slice(1));
 const m=matches.get(Number(params.get('id')));
 const rev=++version;
 tab=params.has('pairs')?'pairs':params.has('saved')?'saved':'home';
 if(m&&!$('browse').hidden)offset=window.scrollY;
 $('browse').hidden=!!m;$('detail').hidden=!m;
 document.querySelectorAll('[data-tab]').forEach(a=>a.classList.toggle('selected',a.dataset.tab===tab));
 updateN();
 if(m){
  lastList=uri({id:'',compare:'',team:'',part:''});
  window.scrollTo(0,0);detail(m,params,rev);
 }else{
  $('detail').replaceChildren();collection(params);
  window.scrollTo(0,lastList===location.hash?offset:0);lastList='';offset=0
 }
}
history.scrollRestoration='manual';
window.addEventListener('hashchange',route);
route();
