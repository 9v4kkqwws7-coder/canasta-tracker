const defaults = ['MU','AS']
const now = () => new Date().toISOString()
const fresh = (teams=defaults) => ({teams, rounds:[], startedAt:now()})
const day = d => new Date(d).toLocaleDateString('sv-SE')
const sides = [0,1]
const names = team => team.split('+').map(n=>n.trim()).filter(Boolean)
function validateTeams(teams){
  if(!Array.isArray(teams)||teams.length!==2||teams.some(t=>typeof t!=='string'||!names(t).length||t.length>60))
    throw Error('Bitte beide Teams angeben.')
  const people=teams.flatMap(names).map(n=>n.toLowerCase())
  if(new Set(people).size!==people.length) throw Error('Jede Person darf nur einmal mitspielen.')
}
function validateRound(r){
  if([r.mu,r.as].some(n=>!Number.isSafeInteger(n)||Math.abs(n)>999999))
    throw Error('Bitte ganze Punktzahlen eingeben.')
  const red=[r.redMu??0,r.redAs??0]
  if(red.some(n=>!Number.isInteger(n)||n<0)||red[0]+red[1]>4)
    throw Error('Pro Runde gibt es höchstens vier rote Dreien.')
}
function normalize(input){
  const s=structuredClone(input)
  if(!Array.isArray(s?.games)||!s.current||s.version>2) throw Error('Unbekanntes Backupformat.')
  const ids=new Set()
  for(const [i,g] of [...s.games,s.current].entries()){
    const done=i<s.games.length
    if(!Array.isArray(g?.rounds)||done&&(!g.rounds.length||!Number.isFinite(Date.parse(g.finishedAt))))
      throw Error('Ungültiger Spielverlauf.')
    g.teams??=[...defaults]
    validateTeams(g.teams)
    if(done){
      g.id??='legacy-'+g.finishedAt+'-'+i
      if(typeof g.id!=='string'||ids.has(g.id)) throw Error('Ungültige Spiel-ID.')
      ids.add(g.id)
    }
    g.rounds.forEach(validateRound)
  }
  s.version=2
  return s
}
function analyze(g){
  let score=[0,0], leader=0, changes=0
  const path=[[0,0]], red=[0,0], deficit=[0,0]
  for(const r of g.rounds){
    score=[score[0]+r.mu,score[1]+r.as]
    path.push(score)
    red[0]+=r.redMu??0
    red[1]+=r.redAs??0
    const next=Math.sign(score[0]-score[1])
    if(next&&leader&&leader!==next) changes++
    leader=next||leader
    for(const i of sides) deficit[i]=Math.max(deficit[i],score[1-i]-score[i])
  }
  const margin=Math.abs(score[0]-score[1])
  const winner=margin ? Number(score[1]>score[0]) : -1
  return {score,path,changes,red,deficit,margin,winner}
}
function ranking(games,individual=false){
  const rows=new Map()
  for(const g of games){
    const a=analyze(g)
    for(const i of sides){
      const team=names(g.teams[i]).sort().join(' + ')
      for(const name of individual?names(team):[team]){
        const v=rows.get(name)??{name,n:0,w:0,run:0,longest:0,sum:0,red:0,rounds:0,fours:0,best:-Infinity,worst:Infinity,comeback:0}
        v.n++
        v.sum+=a.score[i]
        v.red+=a.red[i]
        for(const r of g.rounds){
          v.rounds++
          if((i?r.redAs:r.redMu)===4)v.fours++
          const p=i?r.as:r.mu
          v.best=Math.max(v.best,p)
          v.worst=Math.min(v.worst,p)
        }
        if(a.winner===i){
          v.w++
          v.longest=Math.max(v.longest,++v.run)
          v.comeback=Math.max(v.comeback,a.deficit[i])
        } else v.run=0
        rows.set(name,v)
      }
    }
  }
  return [...rows.values()].sort((a,b)=>b.w-a.w||b.w/b.n-a.w/a.n)
}
if(typeof module!=='undefined') module.exports={normalize,analyze,ranking}
