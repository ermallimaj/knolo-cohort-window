import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compare } from './cohorts.mjs'

const rows = JSON.parse(readFileSync(new URL('trials.json', import.meta.url)))
const trial = (id, signup, orders) => ({id, group:id[0], signup, orders})
const snapshot = (data, w) => data.map(t => ({...t, orders:t.orders.filter(d => d<w)}))

test('one observed prefix permits opposite final rankings', () => {
  const early = snapshot(rows,8)
  assert.deepEqual(compare(early,8),compare(rows,8))
  assert.equal(compare(early,8).status,'unresolved')
  assert.equal(compare(early,13).leader,'A')
  assert.equal(compare(rows,13).leader,'B')
  assert.deepEqual(compare(rows,8).bounds.map(x=>[x.floor,x.ceiling]),[[2,2],[1,4]])
})

test('day zero, right edge, repeats, future and earlier orders', () => {
  const data = [trial('A',2,[2,2,8]),trial('B',2,[1,9])]
  assert.equal(compare(data,9).bounds[0].converted,1)
  assert.equal(compare(data,9).bounds[1].closed,1)
  assert.equal(compare(data,8).status,'unresolved')
  assert.equal(compare(data,9).leader,'A')
  assert.equal(compare(data,10).leader,'A')
})

test('touching intervals, unequal sizes and a decision ahead of maturity', () => {
  const data=[trial('A',0,[1]),trial('B',6,[6]),trial('B2',6,[])]
  assert.equal(compare(data,7).status,'unresolved')
  assert.equal(compare(data,13).leader,'A')
  assert.equal(compare(data.slice(0,2),7).status,'tie')
  data.push(trial('B3',0,[]))
  assert.equal(compare(data,7).leader,'A')
})

test('bad identifiers, incomplete enrollment and missing watermarks stop the calculation', () => {
  assert.throws(()=>compare([...rows,rows[0]],8),/repeated/)
  assert.throws(()=>compare(rows,6),/Enrollment/)
  assert.throws(()=>compare(rows),/completeness/)
  assert.throws(()=>compare([trial('A',1,[1.4])],8),/integer/)
  assert.throws(()=>compare(rows.slice(0,4),8),/two nonempty/)
})

test('every possible completion agrees with the interval decision across 3,025 state pairs', () => {
  // Encode 1..5 members using C for a known conversion, X for closed and ? for pending.
  const groups = []
  for (let n=1;n<=5;n++) for(let c=0;c<=n;c++) for(let p=0;p<=n-c;p++){
    groups.push('C'.repeat(c)+'?'.repeat(p)+'X'.repeat(n-c-p))
  }
  const make = (s,g) => [...s].map((v,i)=>trial(g+i,v==='?'?6:0,v==='C'?[0]:[]))
  const outcomes = s => {
    let counts = [0]
    for (const v of s) counts = v==='?' ? counts.flatMap(x=>[x,x+1]) : counts.map(x=>x+Number(v==='C'))
    return counts
  }
  for (const a of groups) for(const b of groups) {
    const results = new Set()
    for (const x of outcomes(a)) for (const y of outcomes(b)) {
      const d=x*b.length-y*a.length
      results.add(d>0?'A':d<0?'B':'tie')
    }
    const r = compare([...make(a,'A'), ...make(b,'B')],7)
    assert.equal(r.leader??r.status,results.size===1?[...results][0]:'unresolved')
  }
  assert.equal(groups.length,55)
})
