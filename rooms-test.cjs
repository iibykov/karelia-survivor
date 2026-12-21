const assert=require('node:assert/strict')
const WebSocket=require('ws')
const {createGame}=require('./server.cjs')
async function run(){
 const server=process.argv[2]?null:createGame(Buffer.from('test'))
 if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url=process.argv[2]||'http://127.0.0.1:'+server.address().port
 const sockets=[]
 async function enter(id,code,key,expected='welcome'){
   const ws=new WebSocket(url.replace('http','ws')+'/play',{origin:url})
   sockets.push(ws)
   const send=o=>ws.send(JSON.stringify(o))
   function wait(fn){
     return new Promise((resolve,reject)=>{
       const timeout=setTimeout(()=>reject(Error('timeout '+id+' '+fn)),5000)
       const h=b=>{const data=JSON.parse(b);if(fn(data)){ws.off('message',h);clearTimeout(timeout);resolve(data)}}
       ws.on('message',h)
       ws.once('error',reject)
     })
   }
   ws.once('open',()=>send({type:'join',id,code,key}))
   return {...await wait(x=>x.type===expected),ws,send,wait}
 }
 try{
   assert.equal((await fetch(url+'/cast.local.json')).status,404)
   const a=await enter(5),b=await enter(2,a.code),c=await enter(1,a.code)
   assert.ok((await enter(5,a.code,null,'error')).taken.includes(5))
   const extra=await Promise.all([0,3,4].map(id=>enter(id,a.code)))
   for(const p of [a,b,...extra])p.send({type:'pose',activity:'fish',angle:.35,length:34})
   c.send({type:'pose',activity:'range'})
   const list=await c.wait(m=>m.players?.filter(p=>p.length===34).length===5)
   assert.notEqual(list.week.trip,a.code)
   assert.equal(new Set(list.players.map(p=>p.slot)).size,6)
   const anglers=[a,b,...extra]
   const pair=anglers.filter(p=>list.players.find(o=>o.id===p.id).slot<3)
   pair[0].send({type:'pose',activity:'fish',net:true})
   await c.wait(m=>m.players?.some(p=>p.net))
   pair[1].send({type:'assist',partner:pair[0].id})
   await pair[0].wait(m=>m.type==='help'&&m.id===pair[1].id)
   c.send({type:'score',hit:true});a.send({type:'score',grams:770})
   b.send({type:'score',hit:true})
   await extra[0].wait(m=>m.score?.[5].grams===770&&m.score[1].hits===1)
   const solo=await enter(2)
   assert.notEqual(solo.code,a.code)
   assert.equal((await solo.wait(m=>m.score)).players.length,1)
   b.ws.close()
   await a.wait(m=>m.players?.some(p=>p.id===2&&!p.online))
   const reconnect=await enter(2,a.code,b.key)
   const state=await reconnect.wait(m=>m.score)
   assert.equal(state.score[2].hits,0)
   assert.equal(state.players.find(p=>p.id===2).slot,list.players.find(p=>p.id===2).slot)
   reconnect.send({type:'leave'})
   await a.wait(m=>m.players?.length===5)
   await enter(2,a.code)
   console.log('Six players, seats, fishing, shooting, scores, room isolation, reconnect, leave OK')
 }finally{sockets.forEach(s=>s.terminate());server?.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
