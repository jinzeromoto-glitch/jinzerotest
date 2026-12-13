const $ = s => document.querySelector(s)
const main = $('main'), modal = $('dialog'), id = document.body.dataset.id
const lang = localStorage.lang || 'ko'
const t = (ko,en,ja) => ({ko,en,ja})[lang]
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
document.documentElement.lang = lang
document.body.className = localStorage.theme || ''
const routes = ['home','works','exhibitions','notes','about','contact']
const labels = ['Selected Works','Artwork Archive','Online Exhibitions','Research & Notes','About / CV','Contact']
const names = t(['선정 작품','작품 아카이브','온라인 전시','연구 및 노트','작가 소개','연락처'],labels,
 ['選定作品','作品一覧','オンライン展示','研究とノート','プロフィール','お問い合わせ'])
const title = w => esc(w[lang] || w.en)
const image = (w,small=false) => `<img alt="${title(w)}" ${small?'loading="lazy"':''} src="${small?w.id+'/thumb.webp':esc(w.src)}">`
const arrows = `<button data-step="-1" aria-label="${t('이전','Previous','前')}">←</button><button data-step="1" aria-label="${t('다음','Next','次')}">→</button>`
const pad = n => String(n).padStart(2,'0')
const materials = {
 '유화':['유화','Oil','油彩'],
 '캔버스에 유채':['캔버스에 유채','Oil on canvas','キャンバスに油彩'],
 '한지에 한국화물감':['한지에 한국화물감','Korean painting pigments on hanji','韓紙に韓国画用絵具'],
 'oil on hanji':['한지에 유채','Oil on hanji','韓紙に油彩']
}
function fields(w){
 const parts = w.cap.split(' · ')
 const year = /^\d{4}$/.test(parts.at(-1)) ? parts.pop() : ''
 const size = /cm$|호$/.test(parts.at(-1)) ? parts.pop() : ''
 const raw = parts.join(' · ')
 const medium = t(...(Object.values(materials).find(list=>list.includes(raw)) || [raw,raw,raw]))
 return {medium,year,size,caption:[medium,size.replace('호',t('호',' ho','号')),year].filter(Boolean).join(' · ')}
}
fetch('studio.json').then(r=>r.json()).then(start).catch(error=>{
 console.error(error)
 main.insertAdjacentHTML('afterbegin','<p>Loading failed. <a href="">Retry</a></p>')
})
function start(db){
 const all = db.works, find = key => all.find(w=>w.id===key)
 const selected = db.selected.map(find)
 let current = 0, group = all, zoom = 1
 const route = id ? 'works' : location.hash.slice(1)||'home'
 $('header').innerHTML = `<a class="logo" href="./">HEO JINYOUNG</a>
 <nav>${routes.map((r,i)=>`<a class="${route===r?'active':''}" href="./#${r}" title="${names[i]}">${lang==="ja"?names[i]:labels[i]}</a>`).join('')}</nav>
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
   if(w.id==='HJ-12'){
     const img=$('.painting img')
     img.onload=()=>{
       img.onload=null
       if(img.naturalWidth!==1152 || img.naturalHeight!==1536) return
       // Align the photographed painting with the frame and omit the studio wall.
       const canvas=document.createElement('canvas')
       canvas.width=836
       canvas.height=1124
       const ctx=canvas.getContext('2d')
       ctx.setTransform(1,-0.002,0.009,1,-177,-195)
       ctx.drawImage(img,0,0)
       img.src=canvas.toDataURL()
     }
     if(img.complete && img.naturalWidth) img.onload()
   }
   $('.painting').onclick=$('#expand').onclick=()=>open(all,all.indexOf(w))
   $('#pdf').onclick=()=>window.print()
   return
 }
 const section=(i,body)=>`<section id="${routes[i]}"><small>0${i+1}　/　${names[i]}</small><h2>${labels[i]}</h2>${body}</section>`
 const filter=(key,label)=>`<select id="${key}" aria-label="${label}"><option value="">${label}</option>${[...new Set(all.map(w=>fields(w)[key]))].filter(Boolean).map(v=>`<option>${esc(v)}</option>`).join('')}</select>`
 const compare=t('크기 비교','Compare sizes','サイズ比較')
 main.innerHTML=`<div id="home"></div>`+section(1,`
 <div class="bar"><input type="search" placeholder="${t('작품명 검색','Search titles','作品名検索')}">
 ${filter('year',t('연도','Year','制作年'))}${filter('medium',t('재료','Medium','素材'))}
 <button id="compare">${compare} ＋</button><output></output></div>
 <div id="scale" hidden></div><div class="grid"></div>`)+
 section(2,db.portfolios.map((p,i)=>`<button class="show" data-index="${i}">${image(find(p.ids[0]),true)}<span>${esc(p.title)}</span> ${pad(p.ids.length)}　↗</button>`).join(''))+
 section(3,`<div class="text"><small>현대산수연구 · Paintings 2026 · Heo Jin Yeong</small><h3>Artist Statement</h3>${db.statement.map(s=>'<p lang="ko">'+esc(s)+'</p>').join('')}</div>`)+
 section(4,`<div class="text"><h3>허진영　Jinyoung Heo</h3>${t('회화작가.<br>세종대학교 회화과 한국화 전공 재학.','Painter based in Seoul, Korea.<br>Currently studying Korean painting at Sejong University.','ソウルを拠点とする画家。世宗大学校で韓国画を専攻。')}</div>`)+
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
 document.querySelectorAll('.show').forEach(b=>b.onclick=()=>open(db.portfolios[b.dataset.index].ids.map(find),0))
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
