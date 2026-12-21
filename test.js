const test=require('node:test')
const assert=require('node:assert/strict')
const {normalize,analyze,ranking}=require('./model')
const g={finishedAt:'2026-03-15',rounds:[{mu:-300,as:100},{mu:700,as:100}]}
const input={games:[g],current:{rounds:[]}}
test('Legacy-Backup und stabile IDs',()=>{
  const s=normalize(input)
  assert.deepEqual(normalize(s),s)
  assert.deepEqual(s.games[0].teams,['MU','AS'])
})
test('Führungswechsel und Comeback',()=>{
  const a=analyze(g)
  assert.equal(a.changes,1)
  assert.deepEqual(a.score,[400,200])
  assert.equal(ranking(normalize(input).games)[0].comeback,400)
})
test('Ungültige Eingaben ablehnen',()=>{
  for(const r of [{mu:null,as:2},{mu:1,as:0,redMu:3,redAs:2}]){
    assert.throws(()=>normalize({games:[],current:{rounds:[r]}}))
  }
})
test('Teams mit wechselnder Reihenfolge',()=>{
  const games=['A + B','B + A'].map(t=>({...g,teams:[t,'C']}))
  assert.equal(ranking(games)[0].longest,2)
  assert.equal(ranking(games,true).length,3)
})
