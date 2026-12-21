const SYNC='canastaTrackerSyncV1', BASE='canastaSyncBase2'
let config,timer,busy=false,pending=false
function statusText(message){
  $('#status').textContent=$('#notice').textContent=message
}
function disconnect(){
  clearTimeout(timer)
  config=null
  localStorage.removeItem(SYNC)
  localStorage.removeItem(BASE)
  $('#secret').value=''
  statusText('Nur auf diesem Gerät')
}
function schedule(){
  if(!config?.key)return
  clearTimeout(timer)
  statusText('Lokal gespeichert · Abgleich ausstehend')
  timer=setTimeout(()=>sync(false),900)
}
function initSync(){
  config=JSON.parse(localStorage.getItem(SYNC)||'null')
  $('#url').value=config?.workerUrl||''
  $('#disconnect').onclick=disconnect
  $('#sync').onclick=()=>sync(true)
  $('#connect').onclick=()=>{
    const workerUrl=$('#url').value.trim().replace(/\/+$/,'')
    const key=$('#secret').value.trim()
    if(!/^https:\/\/[^/]+/.test(workerUrl)||!key)return alert('HTTPS-Adresse und Schlüssel eingeben.')
    disconnect()
    config={workerUrl,key}
    localStorage.setItem(SYNC,JSON.stringify(config))
    sync(true)
  }
  window.addEventListener('online',()=>sync(false))
  if(config?.key)sync(false)
  else statusText('Nur auf diesem Gerät')
}
const blank=s=>!s.games.length&&!s.current.rounds.length
const summary=s=>s.games.length+' Spiele, '+s.current.rounds.length+' laufende Runden'
async function sync(manual){
  if(!config?.key)return statusText('Nur lokal · zum Abgleich erst verbinden')
  if(busy){pending=true;return}
  busy=true
  clearTimeout(timer)
  const cfg=config, snapshot=raw, local=state
  const valid=()=>cfg===config&&snapshot===raw&&snapshot===localStorage.getItem(KEY)
  const request=async(method,body)=>{
    const res=await fetch(cfg.workerUrl+'/state',{method,body,cache:'no-store',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Canasta-Key':cfg.key}})
    if(!res.ok)throw Error('HTTP '+res.status)
    return res
  }
  try{
    statusText('Abgleich läuft …')
    const result=await (await request('GET')).json()
    if(!valid())return
    if(!Object.hasOwn(result,'state'))throw Error('Unbekannte Serverantwort')
    const remote=result.state===null?null:normalize(result.state)
    const base=localStorage.getItem(BASE), other=JSON.stringify(remote), here=JSON.stringify(local)
    if(other!==here){
      let pull=remote&&((!base&&blank(local)&&!blank(remote))||base===here&&!blank(remote))
      const push=base===other&&!blank(local)
      if(!pull&&!push){
        if(!manual)return statusText('Unterschiedliche Stände · unter Optionen abgleichen')
        const info='Gerät · '+summary(local)+'\nServer · '+(remote?summary(remote):'leer')
        if(remote&&!blank(remote))pull=confirm(info+'\nServerstand lokal übernehmen? Abbrechen für weitere Optionen.')
        if(!pull&&(blank(local)||!confirm(info+'\nGerätestand hochladen und Serverstand ersetzen?')))
          return statusText('Kein Stand überschrieben')
        if(!pull&&remote)localStorage.setItem(BACK,JSON.stringify([{time:now(),reason:'Server vor Abgleich',state:remote},...copies()].slice(0,10)))
      }
      if(pull){
        if(edit>=0||[...document.querySelectorAll('.points')].some(el=>el.value)||$('#live details[open]')||[...document.querySelectorAll('#round select')].some(el=>el.value!=='0'))
          return statusText('Bitte Eingabe abschließen und erneut abgleichen')
        if(!store(remote,'Vor Abgleich',true))return statusText('Übernahme abgebrochen')
      }else{
        if(!valid())return
        await request('PUT',here)
        if(config!==cfg)return
        localStorage.setItem(BASE,here)
        if(!valid())return
      }
    }
    localStorage.setItem(BASE,JSON.stringify(state))
    statusText('Abgeglichen · '+date(now()))
  }catch(e){if(config===cfg)statusText('Abgleich fehlgeschlagen · '+e.message+' · lokal behalten')}
  finally{busy=false;if(pending){pending=false;schedule()}}
}
