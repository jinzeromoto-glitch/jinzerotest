const $ = s => document.querySelector(s)
const main = $('main'), modal = $('dialog'), id = document.body.dataset.id
const lang = localStorage.lang || 'ko'
const t = (ko,en,ja) => ({ko,en,ja})[lang]
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
document.documentElement.lang = lang
document.body.className = localStorage.theme || ''
const routes = ['home','works','projects','notes','cv','contact']
const labels = ['Selected Works','Artwork Archive','Projects','Research & Notes','Exhibitions & Awards','Contact']
const names = t(['선정 작품','작품 아카이브','프로젝트','연구 및 노트','전시·수상','연락처'],labels,
 ['選定作品','作品一覧','プロジェクト','研究とノート','展覧会・受賞歴','お問い合わせ'])
const title = w => esc(w[lang] || w.en)
// Frame the photographed painting consistently in every gallery view.
function frameSaury(img) {
  img.onload = null
  if (img.naturalWidth !== 1152 || img.naturalHeight !== 1536) return
  const canvas = document.createElement('canvas')
  canvas.width = 828
  canvas.height = 1126
  canvas.getContext('2d').drawImage(img,178,198,828,1126,0,0,828,1126)
  img.src = canvas.toDataURL()
}
const image = (w,small=false) => `<img alt="${title(w)}" ${small?'loading="lazy"':''} ${w.id==='HJ-12'?'onload="frameSaury(this)"':''} src="${small && w.id!=='HJ-12'?w.id+'/thumb.webp':esc(w.src)}">`
const arrows = `<button data-step="-1" aria-label="${t('이전','Previous','前')}">←</button><button data-step="1" aria-label="${t('다음','Next','次')}">→</button>`
const pad = n => String(n).padStart(2,'0')
const materials = {
 '한지에 먹':['한지에 먹','Ink on Hanji','韓紙に墨'],
 '한지에 호분, 수묵, 채색':['한지에 호분, 수묵, 채색','Korean painting pigments, shell white and ink on Hanji','韓紙に胡粉、水墨、彩色'],
 '나무패널에 먹, 유화':['나무패널에 먹, 유화','Ink and oil on wood panel','木製パネルに墨、油彩'],
 '장지에 유채':['장지에 유채','Oil on Jangji','壮紙（韓紙）に油彩'],
 '유화':['유화','Oil','油彩'],
 '캔버스에 유채':['캔버스에 유채','Oil on canvas','キャンバスに油彩'],
 '한지에 한국화물감':['한지에 한국화물감','Korean painting pigments on Hanji','韓紙に韓国画用絵具'],
 '장지에 채색':['장지에 채색','Pigments on Jangji','壮紙（韓紙）に彩色'],
 'oil on hanji':['한지에 유채','Oil on hanji','韓紙に油彩']
}
function fields(w){
 const parts = w.cap.split(' · ')
 const year = /^\d{4}$/.test(parts.at(-1)) ? parts.pop() : ''
 const size = /cm( \(F형 규격 추정\))?$|호$/.test(parts.at(-1)) ? parts.pop()
   .replace('F형 규격 추정',t('F형 규격 추정','F-format estimate','F規格による推定')) : ''
 const raw = parts.join(' · ')
 const medium = t(...(Object.values(materials).find(list=>list.includes(raw)) || [raw,raw,raw]))
 return {medium,year,size,caption:[medium,size.replace('호',t('호',' ho','号')),year].filter(Boolean).join(' · ')}
}
fetch('studio.json?v=cv20261218', {cache:'no-store'}).then(r=>r.json()).then(start).catch(error=>{
 console.error(error)
 main.insertAdjacentHTML('afterbegin','<p>Loading failed. <a href="">Retry</a></p>')
})
function start(db){
 const all = db.works, find = key => all.find(w=>w.id===key)
 const selected = db.selected.map(find)
 let current = 0, group = all, zoom = 1
 const route = id ? 'works' : location.hash.slice(1)||'home'
 $('header').innerHTML = `<a class="logo" href="./">HEO JINYOUNG</a>
 <nav>${routes.map((r,i)=>`<a class="${route===r?'active':''}" href="./#${r}" title="${names[i]}">${lang==="ja"||r==="cv"?names[i]:labels[i]}</a>`).join('')}</nav>
 <select id="lang" aria-label="Language">${['ko','en','ja'].map(l=>`<option value="${l}">${l.toUpperCase()}</option>`).join('')}</select>
 <button id="theme" aria-label="${t('테마','Theme','テーマ')}">◐</button><button id="menu" aria-expanded="false">☰</button>`
 $('#menu').onclick = e=>e.target.setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 $('#lang').value = lang
 $('#lang').onchange = e=>{localStorage.lang=e.target.value;location.reload()}
 $('#theme').onclick = ()=>{document.body.classList.toggle('dark');localStorage.theme=document.body.className}
 const grid = list => list.map(w=>`<a href="${w.id}/">${image(w,true)}<b>${title(w)}</b><small>${esc(fields(w).caption)}</small></a>`).join('')
 const open = (list,n) => {
   group=list; current=n; zoom=1
   if(!modal.open) modal.showModal()
   const w=group[n]
   modal.innerHTML=`<div class="viewer">${image(w)}</div><div class="bar">${arrows}<a href="${w.id}/">${title(w)} ↗</a>
    <button data-zoom="-1">−</button><button data-zoom="1">+</button>
    <button id="full" aria-label="Fullscreen">⛶</button><button id="close" aria-label="Close">×</button></div>`
   $('#close').onclick=()=>modal.close()
   $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():modal.requestFullscreen?.()
   if(!modal.requestFullscreen) $('#full').hidden=true
 }
 modal.onclose=()=>{if(document.fullscreenElement) document.exitFullscreen()}
 function step(d){
   if(modal.open) open(group,(current+d+group.length)%group.length)
   else hero((slide+d+selected.length)%selected.length)
 }
 document.onclick=e=>{
   const {step:delta,zoom:z}=e.target.dataset
   if(delta) step(+delta)
   if(z){
     zoom=Math.min(6,Math.max(1,zoom+Number(z)))
     const v=$('.viewer')
     v.firstChild.style.cssText='width:'+zoom*100+'%;height:'+zoom*100+'%'
     v.scrollTo((v.scrollWidth-v.clientWidth)/2,(v.scrollHeight-v.clientHeight)/2)
   }
 }
 document.onkeydown=e=>{
   if((modal.open||(!id&&scrollY<innerHeight/2)) && !e.target.matches('input,select')){
     if(e.key==='ArrowRight') step(1)
     if(e.key==='ArrowLeft') step(-1)
   }
 }
 if(id){
   const w=find(id)
   main.innerHTML=`<article><button class="painting">${image(w)}</button><aside>
    <a href="./#works">← ${names[1]}</a><h1>${title(w)}</h1>
    <p>${esc(fields(w).caption)}</p><small>${esc(w.series||'')}　${id}</small>
    <p><button id="expand">⛶　${t('확대 보기','Enlarge','拡大')}</button></p>
    <img class="qr" src="${id}/qr.png" alt="QR"><br>
    <a download href="${id}/qr.png">QR ↓</a>　　 <button id="pdf">PDF / ${t('인쇄','Print','印刷')}</button></aside></article>`
   $('.painting').onclick=$('#expand').onclick=()=>open(all,all.indexOf(w))
   $('#pdf').onclick=()=>window.print()
   return
 }
 const section=(i,body)=>`<section id="${routes[i]}"><small>0${i+1}　/　${names[i]}</small><h2>${labels[i]}</h2>${body}</section>`
 const filter=(key,label)=>`<select id="${key}" aria-label="${label}"><option value="">${label}</option>${[...new Set(all.map(w=>fields(w)[key]))].filter(Boolean).map(v=>`<option>${esc(v)}</option>`).join('')}</select>`
 const statementLang = lang !== 'ko' && db.statementTranslations?.[lang] ? lang : 'ko'
 const statementLabel = ({ko:'작가노트',en:'Artist Statement',ja:'アーティスト・ステートメント'})[statementLang]
 const statementTitle = db.statementTitle?.[statementLang] || statementLabel
 const statementParagraphs = db.statementTranslations?.[statementLang] || db.statement
 const local = value => esc(value?.[lang] || value?.ko || value?.en || '')
 const cv = db.cv || {}
 const groupTitle = t('단체전','Group Exhibitions','グループ展')
 const awardTitle = t('수상','Awards','受賞歴')
 const records = (items, html) => `<ul class="cv-records">${items.map(html).join('')}</ul>`
 const dateLabel = record => record.date ? `<p class="cv-date">${esc(record.date)}</p>` : ''
 const exhibitions = records(cv.exhibitions || [], entry => `<li>${dateLabel(entry)}<div><h4>${entry.title ? local(entry.title) : local(entry.venue)}</h4><p>${entry.title ? local(entry.venue) + ' · ' : ''}${local(entry.location)}</p>${entry.details ? `<p>${local(entry.details)}</p>` : ''}</div></li>`)
 const awards = records(cv.awards || [], entry => {
   const w = find(entry.workId)
   return `<li>${dateLabel(entry)}<div><h4>${local(entry.competition)}</h4><p>${local(entry.award)} · ${local(entry.category)}</p>${w ? `<p>${t('수상작','Awarded work','受賞作品')}: <a href="${esc(w.id)}/">${title(w)}</a></p>` : ''}</div></li>`
 })
 const cvSection = `<section id="cv"><h2>${t('전시·수상','Exhibitions & Awards','展覧会・受賞歴')}</h2><div class="cv-group"><h3>${groupTitle}</h3>${exhibitions}</div><div class="cv-group"><h3>${awardTitle}</h3>${awards}</div></section>`
 const compare=t('크기 비교','Compare sizes','サイズ比較')
 main.innerHTML=`<div id="home"></div>`+section(1,`
 <div class="bar"><input type="search" placeholder="${t('작품명 검색','Search titles','作品名検索')}">
 ${filter('year',t('연도','Year','制作年'))}${filter('medium',t('재료','Medium','素材'))}
 <button id="compare">${compare} ＋</button><output></output></div>
 <div id="scale" hidden></div><div class="grid"></div>`)+
 section(2,t('현재 공개된 프로젝트가 없습니다.','No projects are currently available.','現在公開中のプロジェクトはありません。'))+
 section(3,`<div class="text" lang="${statementLang}"><small>2026.10–12 · HEO JINYOUNG</small><h3>${esc(statementTitle)}</h3>${statementParagraphs.map(s=>'<p>'+esc(s)+'</p>').join('')}</div>`)+
 cvSection+
 section(5,db.email?`<a href="mailto:${esc(db.email)}">${esc(db.email)}</a>`:t('공개된 연락처가 없습니다.','No public contact listed.','連絡先は未掲載です。'))+
 '<footer>© 2026 HEO JINYOUNG <a href="./#home">↑ TOP</a></footer>'
 let slide=0
 function hero(n){
   slide=n
   const w=selected[n]
   $('#home').innerHTML=`<div class="intro"><small>허진영　 /　 PAINTINGS</small><h1>Selected<br><i>Works</i></h1>
    <a href="./#works">${names[1]}　↓</a></div>
    <button class="painting">${image(w)}</button>
    <div class="caption"><small>${pad(n+1)}　 ───　${pad(selected.length)}</small>
    <a href="${w.id}/"><h3>${title(w)} ↗</h3><small>${esc(fields(w).caption)}</small></a>
    <div class="bar">${arrows}</div></div>`
   $('.painting').onclick=()=>open(selected,n)
 }
 hero(0)
 function search(){
   const q=$('input').value.trim().toLowerCase()
   const list=all.filter(w=>[w.ko,w.en,w.ja,w.id].join(' ').toLowerCase().includes(q)&&
     ['year','medium'].every(k=>!$('#'+k).value||$('#'+k).value===fields(w)[k]))
   $('.grid').innerHTML=grid(list)
   $('output').textContent=list.length+' / '+all.length
 }
 $('#works').oninput=search
 search()
 const measured=all.filter(w=>fields(w).size.endsWith('cm'))
 const options=measured.map(w=>`<option value="${w.id}">${title(w)}</option>`).join('')
 const scale=$('#scale')
 scale.innerHTML=`<p>${t('cm 실측 표기가 있는 작품 · 긴 변 기준','Works with cm dimensions · longest side','cm表記の作品・長辺基準')}</p>`+
   [0,1].map(i=>`<div><select aria-label="${compare} ${i+1}">${options}</select><figure></figure></div>`).join('')
 function draw(){
   const picks=[...scale.querySelectorAll('select')].map(s=>find(s.value))
   const lengths=picks.map(w=>Math.max(...fields(w).size.match(/[\d.]+/g).map(Number)))
   scale.querySelectorAll('figure').forEach((f,i)=>{
     f.innerHTML=image(picks[i],true)+esc(fields(picks[i]).size)
     f.firstChild.style.width=100*lengths[i]/Math.max(...lengths)+'%'
   })
 }
 $('#compare').disabled=measured.length<2
 if(measured.length>1){
   scale.querySelectorAll('select')[1].value=(measured.find(w=>fields(w).size!==fields(measured[0]).size)||measured[1]).id
   scale.onchange=draw
   scale.oninput=e=>e.stopPropagation()
   $('#compare').onclick=()=>{scale.hidden=!scale.hidden;draw()}
 }
 function navigate(){
   $('nav').classList.remove('open')
   $('#menu').setAttribute('aria-expanded','false')
   const target=location.hash.slice(1)||'home'
   document.querySelectorAll('nav a').forEach((a,i)=>a.classList.toggle('active',routes[i]===target))
   document.getElementById(target)?.scrollIntoView()
 }
 $('nav').onclick=e=>{if(e.target.hash===location.hash) navigate()}
 window.onhashchange=navigate
 if(location.hash) navigate()
}
