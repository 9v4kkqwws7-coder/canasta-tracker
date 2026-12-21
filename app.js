const $=s=>document.querySelector(s)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:1})
const date=d=>new Date(d).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'})
const KEY='canastaTrackerDataV2', BACK=KEY+'-copies'
let raw=localStorage.getItem(KEY)
let state
try{
  state=normalize(raw?JSON.parse(raw):{games:[],current:fresh()})
}catch(error){
  $('main').innerHTML='<article>Der lokale Spielstand lässt sich nicht lesen. Die Originaldaten bleiben erhalten. <button id="recover">Originaldatei sichern</button></article>'
  $('#recover').onclick=()=>download(new Blob([raw]),'Canasta-Original.json')
  throw error
}
let edit=-1
const copies=()=>JSON.parse(localStorage.getItem(BACK)||'[]')
function store(next,reason,remote=false){
  try{
    if(localStorage.getItem(KEY)!==raw) throw Error('In anderem Tab geändert. Bitte neu laden.')
    const checked=normalize(next)
    if(!remote) checked.updatedAt=now()
    const value=JSON.stringify(checked)
    if(reason){
      const backup={time:now(),reason,state:reason==='Spielende'?checked:state}
      localStorage.setItem(BACK,JSON.stringify([backup,...copies()].slice(0,10)))
    }
    localStorage.setItem(KEY,value)
    raw=value
    state=checked
  }catch(e){alert('Speichern abgebrochen. '+e.message);return false}
  edit=-1
  render()
  if(!remote) schedule()
  return true
}
function change(fn,reason){
  const next=structuredClone(state)
  fn(next)
  return store(next,reason)
}
function graph(g){
  const {path}=analyze(g)
  if(path.length<2)return ''
  const low=Math.min(...path.flat()), high=Math.max(1,...path.flat())
  const y=p=>106-94*(p-low)/(high-low)
  return `<div class="row"><b class="a">● ${esc(g.teams[0])}</b><b class="b">◆ ${esc(g.teams[1])}</b></div>
  <svg viewBox="0 0 340 126" role="img" aria-label="Punktestand je Runde">
  ${[low,high,...(low<0?[0]:[])].map(p=>`<text x="0" y="${y(p)+3}" fill="#50665d" font-size="10">${fmt(p)}</text><path d="M56 ${y(p)}H335" stroke="#dee6dc"/>`).join('')}
  ${sides.map(i=>`<polyline class="${i?'b':'a'}" points="${path.map((r,j)=>(56+276*j/(path.length-1))+','+y(r[i])).join(' ')}" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="${i?'6 3':'none'}"/>`).join('')}
  <text x="55" y="123" font-size="10">Start</text><text x="335" y="123" text-anchor="end" font-size="10">Runde ${g.rounds.length}</text></svg>`
}
function rounds(g,live=false){
  const a=analyze(g)
  if(!g.rounds.length)return ''
  return `<article>${graph(g)}<table><thead><tr><th>Rd.</th><th>Punkte</th><th>Stand</th><th>♥ 3</th></tr></thead><tbody>
  ${g.rounds.map((r,i)=>`<tr><td>${live?'<button data-edit="'+i+'">'+(i+1)+' ✎</button>':i+1}</td><td>${fmt(r.mu)} / ${fmt(r.as)}</td><td>${a.path[i+1].map(fmt).join(' / ')}</td><td>${r.redMu||0}/${r.redAs||0}</td></tr>`).join('')}
  </tbody></table><p>Rote Dreien gesamt · ${a.red.join(' / ')}<br>Größter Rückstand · ${a.deficit.map(fmt).join(' / ')}<br>Führungswechsel · ${a.changes}</p>
  ${live?'<button data-del="'+(g.rounds.length-1)+'">Letzte Runde löschen</button>':''}</article>`
}
function liveView(){
  const g=state.current,a=analyze(g),r=g.rounds[edit]
  const people=[...new Set(state.games.flatMap(g=>g.teams.flatMap(names)))]
  $('#live').innerHTML=`<div class="board grid">${sides.map(i=>`<div>${esc(g.teams[i])}<b>${fmt(a.score[i])}</b><small>${a.score[i]>=5000?'ZIEL ERREICHT':'NOCH '+fmt(5000-a.score[i])}</small></div>`).join('')}</div>
  ${!g.rounds.length?`<details><summary>Teams ändern</summary><p>Namen mit + trennen, z. B. Anna + Tom.</p><datalist id="people">${people.map(n=>'<option>'+esc(n)+'</option>').join('')}</datalist>
  <form id="teams">${g.teams.map((t,i)=>`<label>Team ${i+1}<input required maxlength="60" list="people" value="${esc(t)}"></label>`).join('')}<button>Teams übernehmen</button></form></details>`:''}
  <article><h3>Runde ${r?edit+1+' bearbeiten':g.rounds.length+1}</h3>
  <form id="round"><div class="grid">${sides.map(i=>`<div><label>${esc(g.teams[i])}<span class="row"><input class="points" inputmode="numeric" placeholder="0" required value="${r?(i?r.as:r.mu):''}"><button type="button" data-sign="${i}" aria-label="Vorzeichen wechseln">±</button></span></label>
  <label>Rote Dreien<select>${[0,1,2,3,4].map(n=>'<option '+(n===(i?r?.redAs:r?.redMu)?'selected':'')+'>'+n+'</option>').join('')}</select></label></div>`).join('')}</div>
  <button class="primary">${r?'Änderung':'Runde'} speichern</button></form>
  ${r?`<button data-edit="-1">Abbrechen</button> <button data-del="${edit}">Runde löschen</button>`:''}</article>
  ${g.rounds.length?'<div class="row"><button id="restart">Spiel verwerfen</button><button id="finish">Spiel beenden</button></div>':''}${rounds(g,true)}`
  if($('#teams')) $('#teams').onsubmit=e=>{
    e.preventDefault()
    const teams=[...e.target.querySelectorAll('input')].map(el=>names(el.value).join(' + '))
    change(s=>s.current.teams=teams)
  }
  $('#round').onsubmit=e=>{
    e.preventDefault()
    const [mu,as]=[...document.querySelectorAll('.points')].map(el=>/^-?\d+$/.test(el.value.trim())?Number(el.value):NaN)
    const [redMu,redAs]=[...e.target.querySelectorAll('select')].map(el=>Number(el.value))
    if(change(s=>{
      if(!s.current.rounds.length)s.current.startedAt=now()
      s.current.rounds[edit<0?g.rounds.length:edit]={mu,as,redMu,redAs}
    },r?'Korrektur':null)&&Math.max(...analyze(state.current).score)>=5000) finish()
  }
}
function finish(){
  if(!confirm('Spiel mit '+analyze(state.current).score.map(fmt).join(' zu ')+' abschließen?'))return
  change(s=>{
    s.games.push({...s.current,id:crypto.randomUUID(),finishedAt:now()})
    s.current=fresh(s.current.teams)
  },'Spielende')
}
const ordered=()=>[...state.games].sort((a,b)=>Date.parse(a.finishedAt)-Date.parse(b.finishedAt))
function evenings(games){
  const groups=new Map()
  for(const g of games){
    const key=day(g.finishedAt)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(g)
  }
  return [...groups.values()]
}
function leaders(games){
  const rows=ranking(games)
  return rows.filter(r=>r.w===rows[0].w)
}
function historyView(){
  $('#history').innerHTML='<h2>Spielabende</h2>'+(evenings(ordered()).reverse().map(gs=>{
    const top=leaders(gs)
    return `<article><h3>${date(gs[0].finishedAt).split(',')[0]}</h3>
    ${top.length===1?'Tagessieg · '+esc(top[0].name):'Gleichstand'}<p>${ranking(gs).map(v=>esc(v.name)+' · '+v.w+(v.w===1?' Sieg · ':' Siege · ')+fmt(v.sum)+' Punkte').join('<br>')}</p>
    ${gs.map((g,j)=>{
      const a=analyze(g),i=state.games.indexOf(g)
      return `<details><summary>Spiel ${j+1} · ${g.teams.map(esc).join(' / ')}<br>${a.score.map(fmt).join(' : ')} · ${a.winner<0?'Remis':esc(g.teams[a.winner])+' gewinnt'}</summary>
      <p>${date(g.finishedAt)} · Abstand ${fmt(a.margin)}</p>${rounds(g)}
      <button data-share="${i}">Bild teilen</button> <button data-remove="${i}">Spiel löschen</button></details>`
    }).join('')}</article>`
  }).join('')||'Noch keine abgeschlossenen Spiele.')
}
function statsView(){
  const p=$('#period').selectedIndex,today=day(now()),year=Number(today.slice(0,4))
  $('#dates').hidden=p!==4
  const games=ordered().filter(g=>{
    const d=day(g.finishedAt)
    return [true,d.startsWith(String(year)),d.startsWith(String(year-1)),d.startsWith(today.slice(0,7)),d>=($('#from').value||'')&&d<=($('#until').value||'9999')][p]
  })
  if(!games.length){$('#stats').textContent='Keine abgeschlossenen Spiele im Zeitraum.';return}
  const nights=evenings(games), wins=nights.map(leaders).filter(a=>a.length===1).map(a=>a[0].name)
  const lengths=games.map(g=>g.rounds.length), margins=games.map(g=>analyze(g).margin).filter(Boolean)
  const avg=arr=>arr.length?fmt(arr.reduce((a,b)=>a+b,0)/arr.length):'–'
  $('#stats').innerHTML=`<article><h3>${games.length} Spiele · ${nights.length} Spielabende</h3>
  ${lengths.reduce((a,b)=>a+b,0)} Runden · Ø ${avg(lengths)} Runden · Ø Siegabstand ${avg(margins)}
  <p>Kürzestes / längstes Spiel · ${Math.min(...lengths)} / ${Math.max(...lengths)} Runden<br>
  Knappster / höchster Sieg · ${margins.length?fmt(Math.min(...margins))+' / '+fmt(Math.max(...margins)):'–'}</p></article>
  <h2>Teams & Rekorde</h2>
  ${ranking(games).map(v=>`<article><h3>${esc(v.name)} · ${fmt(100*v.w/v.n)} %</h3>
  ${v.w} Siege aus ${v.n} Spielen · ${wins.filter(n=>n===v.name).length} Tagessiege
  <p>Ø Endstand · ${fmt(v.sum/v.n)}<br>Beste / schwächste Runde · ${fmt(v.best)} / ${fmt(v.worst)}<br>
  Siegesserie aktuell / längste · ${v.run} / ${v.longest}<br>Größtes Comeback · ${fmt(v.comeback)} Punkte<br>Rote Dreien · ${v.red} · Ø ${fmt(v.red/v.rounds)} je Runde<br>Vierersätze · ${v.fours}</p></article>`).join('')}
  <article><h3>Persönliche Bilanz</h3><table><tr><th>Name</th><th>Spiele</th><th>Siege</th><th>Quote</th></tr>
  ${ranking(games,true).map(v=>`<tr><td>${esc(v.name)}</td><td>${v.n}</td><td>${v.w}</td><td>${fmt(100*v.w/v.n)} %</td></tr>`).join('')}</table></article>`
}
function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function share(g){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=720
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#103e35';ctx.fillRect(0,0,1080,720)
  ctx.textAlign='center'
  function line(s,y,size,color='#fff'){
    ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,540,y,980)
  }
  const a=analyze(g)
  line('♣  CANASTA   /   '+date(g.finishedAt),110,36,'#a9dbc8')
  line(g.teams.join('   /   '),245,54)
  line(a.score.map(fmt).join(' : '),400,126)
  line(a.winner<0?'Gleichstand':'Sieg für '+g.teams[a.winner],535,54,'#ffcb8c')
  line(g.rounds.length+' Runden   ·   Rote Dreien '+a.red.join(' / '),635,36)
  canvas.toBlob(async blob=>{
    const f=new File([blob],'Canasta.png',{type:'image/png'})
    try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f]})}
    catch(e){if(e.name==='AbortError')return}
    download(blob,f.name)
  })
}
function restore(input){
  try{
    const next=normalize(input)
    if(confirm(next.games.length+' Spiele und '+next.current.rounds.length+' laufende Runden übernehmen? Der bisherige Stand wird gesichert und Sync getrennt.')){
      disconnect()
      store(next,'Vor Wiederherstellung')
    }
  }catch(e){alert(e.message)}
}
$('#download').onclick=()=>download(new Blob([JSON.stringify(state)],{type:'application/json'}),'Canasta-'+day(now())+'.json')
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{restore(JSON.parse(await file.text()))}catch{alert('Ungültige JSON-Datei.')}
}
$('#reset').onclick=()=>{
  if(confirm('Sync trennen und Spielstand nur hier zurücksetzen? Lokale Sicherungen bleiben erhalten.')){
    disconnect()
    store({games:[],current:fresh()},'Vor Zurücksetzen')
  }
}
document.addEventListener('click',e=>{
  const d=e.target.dataset
  if('sign' in d){
    const el=document.querySelectorAll('.points')[d.sign]
    el.value=el.value.startsWith('-')?el.value.slice(1):'-'+el.value
    el.focus()
  }
  if('edit' in d){edit=+d.edit;liveView();$('.points').focus()}
  if('del' in d&&confirm('Runde löschen?')) change(s=>s.current.rounds.splice(+d.del,1),'Vor Löschen')
  if('remove' in d&&confirm('Spiel löschen?')) change(s=>s.games.splice(+d.remove,1),'Vor Löschen')
  if('share' in d)share(state.games[d.share])
  if('restore' in d)restore(copies()[d.restore].state)
  if(e.target.id==='finish')finish()
  if(e.target.id==='restart'&&confirm('Laufendes Spiel verwerfen?'))change(s=>s.current=fresh(s.current.teams),'Vor Neustart')
})
function render(){
  liveView()
  historyView()
  statsView()
  $('#copies').innerHTML=copies().map((c,i)=>`<p>${date(c.time)} · ${esc(c.reason)} · ${c.state.games.length} Spiele <button data-restore="${i}">Übernehmen</button></p>`).join('')
}
document.querySelectorAll('nav button').forEach((btn,i)=>btn.onclick=()=>{
  document.querySelectorAll('section').forEach((s,j)=>s.hidden=i!==j)
  $('nav .active')?.classList.remove('active')
  btn.classList.add('active')
  window.scrollTo(0,0)
})
for(const id of ['period','from','until']) $('#'+id).onchange=statsView
$('nav button').classList.add('active')
render()
initSync()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
