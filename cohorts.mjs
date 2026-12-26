import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const validDay = d => Number.isSafeInteger(d) && d >= 0 && d <= Number.MAX_SAFE_INTEGER - 7

export function compare(trials, watermark) {
  if (!validDay(watermark)) throw new Error('Use an exclusive completeness day.')
  const rows = new Map()
  const seen = new Set()
  for (const {id, group, signup, orders} of trials) {
    if (typeof id !== 'string' || !id.trim() || seen.has(id)) throw new Error('Invalid or repeated trial ID.')
    seen.add(id)
    if (typeof group !== 'string' || !group.trim()) throw new Error('Missing group.')
    if (!validDay(signup) || signup >= watermark) throw new Error('Enrollment must be complete before the cutoff.')
    if (!Array.isArray(orders) || !orders.every(validDay)) throw new Error('Expected integer order days.')
    if (!rows.has(group)) rows.set(group, {group, total:0, converted:0, possible:0, closed:0})
    const row = rows.get(group)
    row.total++
    const end = signup + 7
    if (orders.some(day => day >= signup && day < Math.min(end, watermark))) row.converted++
    else if (end > watermark) row.possible++
    else row.closed++
  }
  if (rows.size !== 2) throw new Error('Supply two nonempty groups.')
  const bounds = [...rows.values()].sort((a,b) => a.group < b.group ? -1 : 1)
  for (const row of bounds) {
    row.floor = row.converted
    row.ceiling = row.converted + row.possible
  }
  const [a,b] = bounds
  const ahead = (x,y) => BigInt(x.floor)*BigInt(y.total) > BigInt(y.ceiling)*BigInt(x.total)
  const leader = ahead(a,b) ? a.group : ahead(b,a) ? b.group : null
  const status = leader ? 'decided' : a.possible + b.possible === 0 ? 'tie' : 'unresolved'
  return {watermark, bounds, status, leader}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const path = process.argv[3] ?? new URL('trials.json', import.meta.url)
  const trials = JSON.parse(readFileSync(path, 'utf8'))
  console.log(JSON.stringify(compare(trials, Number(process.argv[2] ?? 8)), null, 2))
}
