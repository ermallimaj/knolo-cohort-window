import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('.', import.meta.url))
const modules = join(resolve(process.env.KNOLO_KIT || root), 'node_modules', '@knolo')
const bin = (pkg, name) => join(modules, pkg, 'bin', name + '.mjs')
const cli = bin('cli', 'knolo')
const box = bin('box', 'knolo-box')
const sandbox = mkdtempSync(join(tmpdir(), 'cohort-'))
const path = (...parts) => join(sandbox,...parts)
const opts = {cwd:sandbox, windowsHide:true, env:{
  HOME:sandbox, USERPROFILE:sandbox, TMP:sandbox, TEMP:sandbox,
  ...(process.env.SystemRoot ? {SystemRoot:process.env.SystemRoot} : {})
}}
const run = (tool, ...args) => execFileSync(process.execPath,[tool,...args],{...opts,encoding:'utf8',timeout:30000})
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const put = (file,v) => writeFileSync(file, JSON.stringify(v,null,2)+'\n')
const pinned = join(root,'evidence')
const out = process.argv.includes('--record') ? pinned : path('replay')
mkdirSync(out)
const data = f => join(out, f)
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex')
mkdirSync(path('notes'))
for (const file of ['window.md','watermark.md','example.md']) {
  const bytes = readFileSync(join(root,'notes',file),'utf8').replaceAll('\r\n','\n')
  writeFileSync(path('notes',file),bytes)
}
put(path('box.json'),{
  output:path('image'),grokHome:path('empty'),agents:['demo'],agentId:'demo',autoRebuild:false,
  scopes:{files:{roots:[path('notes')]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}
})
run(box,'build','--config',path('box.json'))
run(box,'export','--config',path('box.json'),'--out',path('public'),'--license','Apache-2.0')
const image = data('cohorts.v5')
copyFileSync(path('public','files.v5'),image)
copyFileSync(path('image','policy.json'),data('policy.json'))
const {sha256,stateRoot} = json(path('image','pins.json')).scopes.files
assert.equal(sha(image),sha256)
put(data('pin.json'),{sha256,stateRoot})
assert.equal(JSON.parse(run(cli,'verify',image)).verified,true)
const config = path('mount.json')
const audit = path('audit')
run(cli,'mount','add','sha256:'+sha256,'--path',image,'--policy',data('policy.json'),
    '--config',config,'--id','cohorts','--agent','analyst','--audit-dir',audit)

async function search() {
  const server = spawn(process.execPath,[bin('mcp','knolo-mcp'),'--config',config],{...opts,stdio:['pipe','pipe','inherit']})
  const lines = createInterface({input:server.stdout})[Symbol.asyncIterator]()
  const timer = setTimeout(()=>server.kill(),20000)
  const send = payload => server.stdin.write(JSON.stringify({jsonrpc:'2.0',...payload})+'\n')
  async function request(id,method,params) {
    send({id,method,params})
    for (;;) {
      const {done,value} = await lines.next()
      if (done) throw new Error('MCP closed before replying')
      const response = JSON.parse(value)
      if (response.id !== id) continue
      if (response.error) throw new Error(JSON.stringify(response.error))
      if (response.result.isError) throw new Error(response.result.content[0].text)
      return response.result
    }
  }
  try {
    await request(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'cohort-demo',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    const result = await request(2,'tools/call',{name:'knolo_search',arguments:{
      query:'exclusive watermark unfinished cohort ceiling',imageIds:['cohorts'],limit:1
    }})
    const hit = JSON.parse(result.content[0].text)
    const receiptId = JSON.stringify(hit).match(/qr_[a-f0-9]+/)?.[0]
    assert.ok(receiptId, 'Missing search receipt')
    const record = json(join(audit,receiptId+'.json'))
    assert.equal(record.hitCount,1)
    const objectId = record.returned[0].objectId
    const read = await request(3,'tools/call',{name:'knolo_get',arguments:{
      imageId:'cohorts', objectId, stateRoot
    }})
    const excerpt = JSON.stringify(JSON.parse(read.content[0].text))
    assert.match(excerpt, /The exclusive watermark W/)
    assert.match(excerpt, /If endpoints touch/)
    return receiptId
  } finally {
    clearTimeout(timer)
    server.stdin.end()
    server.kill()
  }
}

const id = await search()
const receipt = data('receipt.json')
run(cli,'receipt','export',id,'--config',config,'--out',receipt,'--redact')
const verify = (file,pack) => run(cli,'receipt','verify',file,'--pack',pack)
const cite = (file,pack) => run(cli,'receipt','cite',file,'--pack',pack)
const verified = verify(receipt,image)
const cited = cite(receipt,image)
writeFileSync(data('verify.txt'),verified)
writeFileSync(data('cite.txt'),cited)
console.log({sha256,stateRoot},verified,cited)
assert.equal(JSON.parse(verified).ok,true)
assert.equal(JSON.parse(cited).pack.stateRoot,stateRoot)
assert.equal(json(receipt).receipt.returned.length,1)
assert.equal(json(receipt).redacted.caller,true)
if (out !== pinned) {
  const archived = join(pinned,'cohorts.v5')
  const original = join(pinned,'receipt.json')
  assert.deepEqual(json(join(pinned,'pin.json')),{sha256,stateRoot})
  assert.equal(sha(archived),sha256)
  assert.equal(verify(original,archived).trim(),readFileSync(join(pinned,'verify.txt'),'utf8').trim())
  assert.equal(cite(original,archived).trim(),readFileSync(join(pinned,'cite.txt'),'utf8').trim())
  console.log('Archived receipt, citation and independent rebuild agree.')
}
