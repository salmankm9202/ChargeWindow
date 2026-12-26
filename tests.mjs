import test from 'node:test'
import assert from 'node:assert/strict'
import example from './sample.json' with {type:'json'}
import {compute,config} from './model.mjs'
import {createApp} from './server.mjs'

test('deterministic and immutable',()=>{
 const copy=structuredClone(example)
 assert.deepEqual(compute(example),compute(copy))
 assert.deepEqual(example,copy)
})
test('every numeric control rejects values beyond its domain',()=>{
 for(const [k,,lo,hi] of config.controls){
   assert.throws(()=>compute({...example,[k]:lo-1}))
   assert.throws(()=>compute({...example,[k]:hi+1}))
 }
})
test('API rejects malformed inputs and recomputes saved runs',async t=>{
 const app=createApp(':memory:')
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(()=>app.close())
 const url='http://127.0.0.1:'+app.address().port+'/api/history'
 const send=payload=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 assert.equal((await send({input:{},label:'Invalid'})).status,400)
 const response=await send({label:'A',input:example,output:'ignore'})
 assert.equal(response.status,201)
 const {id}=await response.json()
 assert.deepEqual((await (await fetch(url+'/'+id)).json()).output,compute(example))
 assert.equal((await (await fetch(url)).json()).length,1)
 assert.equal((await fetch(url+'/999')).status,404)
})
test('overnight wraps, not sorted by tariff',()=>{
 const rows=compute({...example,arrival:23,hours:2}).rows
 assert.deepEqual(rows.map(r=>r[0]),['23:00','00:00'])
})
test('price ordering never costs more than immediate charge',()=>{
 for(let arrival=0;arrival<24;arrival++)for(let hours=1;hours<=24;hours++){
   const r=compute({...example,arrival,hours})
   assert.ok(r.metrics['Saved (€)']>=0)
   assert.ok(r.rows.every(x=>x[2]<=example.power&&x[3]<=example.target))
 }
})
test('unreachable target and already charged vehicle',()=>{
 assert.ok(compute({...example,hours:1}).metrics['Missing (kWh)']>0)
 assert.equal(compute({...example,target:10}).metrics['Cost (€)'],0)
})
test('losses and partial final interval',()=>{
 const r=compute({...example,start:0,target:10,capacity:50,efficiency:80})
 assert.equal(r.rows.reduce((s,v)=>s+v[2],0),6.25)
})
