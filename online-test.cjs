const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {createGame}=require('./server.cjs')
async function run(){
 const errors=[]
 // Render the same game with a deterministic clock so three SwiftShader clients
 // can share the GPU. Networking still runs through actual browser WebSockets.
 const src=fs.readFileSync('game.js','utf8').replace('requestAnimationFrame(run)\n net.entry()', 'net.entry()')
 const hooks=`
 window.weekState=()=>net.world?.week
 window.voyageStep=()=>{dt=.05;t+=dt;if(mode==='ride')trip.step(state,keys,dt);if(state.hauling)carryTogether();stepScene();net.update();return [state.x,state.z]}
 window.partnerCast=()=>net.world?.players.some(p=>p.id!==net.id&&p.length>0)
 window.craft=()=>net.world?.week.boats[0]
 window.frame=(count=0)=>{
   for(let j=0;j<count;j++){dt=.045;t+=dt;net.sync(match);if(mode==='minigame')tickRound()}
   net.update();net.sync(match);net.sendPose();stepScene();renderer.render(scene,camera)
   return match?.fish?match.lines.map(l=>l?.length):match?.tour?.hits
 }`
 const js=require('esbuild').buildSync({loader:{'.png':'dataurl'},define:{__LOCAL_CAST__:'null',__TRAIL_GLB__:'null'},stdin:{contents:src+hooks,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text
 const server=createGame(process.env.REAL?fs.readFileSync('online.html'):fs.readFileSync('index.html','utf8').replace('/*BUNDLE*/',()=>js.replace(/<\/script/gi,'<\\/script')))
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+server.address().port
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
 const click=(p,t)=>p.getByText(t,{exact:true}).first().click()
 const shot=(p,n)=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+n+'.jpg'}):null
 async function enter(link,id,phone=false){
   const p=await b.newPage({viewport:phone?{width:412,height:850}:{width:1216,height:800},hasTouch:phone})
   p.setDefaultTimeout(75000)
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,600))})
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-600))})
   await p.addInitScript(()=>{
     const PC=window.RTCPeerConnection
     window.peers=[]
     window.RTCPeerConnection=class extends PC{constructor(...a){super(...a);window.peers.push(this)}}
   })
   await p.goto(link||url)
   if(!link)await click(p,'Играть по сети')
   await p.locator('[data-hero="'+id+'"]').click()
   await click(p,link?'Войти':'Создать комнату')
   await p.waitForSelector('#invite')
   console.log('joined',id)
   return p
 }
 const a=await enter(null,5),link=await a.locator('#invite').inputValue()
 const d=await enter(link,2),c=await enter(link,1,true)
 await a.waitForFunction(()=>document.querySelectorAll('#netPlayers div').length===3)
 await shot(a,'room')
 for(const page of [a,d]){await click(page,'На рыбалку');await click(page,'К забросу')}
 if(!process.env.REAL){
   await a.waitForFunction(()=>window.craft()?.captain===5)
   await a.evaluate(()=>frame(1))
   await a.locator('#helm').click()
   await d.waitForFunction(()=>window.craft()?.motor)
   await a.keyboard.down('w');await a.evaluate(()=>frame(3))
   await d.waitForFunction(()=>window.craft()?.y>.24)
   await a.keyboard.up('w');await a.evaluate(()=>frame(1))
   await a.locator('#windUp').click()
   for(const p of [a,d])await p.waitForFunction(()=>window.craft()?.anchor&&!window.craft().motor)
   const position=await d.evaluate(()=>window.craft().y)
   assert.equal(position,await a.evaluate(()=>window.craft().y))
   await a.evaluate(()=>frame(1));await d.evaluate(()=>frame(1))
   console.log('Helm, movement, shared anchor OK')
 }
 await click(c,'Рогатка')
 await c.waitForSelector('#reticle')
 await a.keyboard.down('Space');process.env.REAL?await a.waitForTimeout(1400):await a.evaluate(()=>frame(22));await a.keyboard.up('Space')
 await c.keyboard.down('Space');process.env.REAL?await c.waitForTimeout(1700):await c.evaluate(()=>frame(20));await c.keyboard.up('Space')
 if(!process.env.REAL){
 await a.evaluate(()=>frame(25))
 await c.evaluate(()=>frame(10))
 await d.waitForFunction(()=>window.partnerCast())
 const lines=await d.evaluate(()=>frame(2))
 console.log('line lengths',lines)
 assert.ok(lines[1]>0)
 }else await a.waitForFunction(()=>document.querySelector('#roomBar')?.textContent.includes('Банки 1'))
 await shot(d,'online');await shot(c,'phone')
 console.log(await a.locator('#roomBar').innerText())
 await d.locator('#roomBar').click()
 await d.waitForFunction(()=>['рыбалка','рогатка','лагерь'].every(v=>document.querySelector('#netPlayers')?.innerText.includes(v)))
 const scoreboard=await d.locator('#netPlayers').innerText()
 console.log(scoreboard)
 assert.match(scoreboard,/1 бан\./)
 if(!process.env.REAL){
   await a.locator('#roomBar').click()
   await c.locator('#roomBar').click()
   await a.locator('[data-pack=pack]').click()
   await a.locator('[data-to="2"]').click()
   await d.waitForFunction(()=>weekState().packs[2]===1)
   console.log('Transfer from personal backpack OK')
   for(const p of [a,d])await p.locator('#voiceJoin').click()
   for(const p of [a,d])await p.waitForFunction(()=>peers.some(x=>x.connectionState==='connected'&&x.getReceivers()[0]?.track.kind==='audio'))
   for(const p of [a,d])await p.locator('#micOff').click()
   console.log('Opt-in RTC with simulated microphones OK')
   for(const p of [a,d])await click(p,'Выйти на озеро')
   for(const p of [a,d]){
      await p.waitForFunction(()=>weekState().voyages[0].captain===5)
      await p.evaluate(()=>voyageStep())
   }
   await click(a,'Малый ход')
   await d.waitForFunction(()=>weekState().voyages[0].x< -171)
   for(const p of [a,d]){
     await p.evaluate(()=>voyageStep())
     await p.locator('#helmsman nav button').last().click()
   }
   console.log('Shared helm and passenger OK')
   for(const p of [a,d])await click(p,'Нести сейф')
   for(let j=0;j<12;j++){
     for(const p of [a,d]){
       await p.waitForFunction(j=>weekState().carry===j,j)
       await p.evaluate(()=>voyageStep())
       await p.locator('#haul').click()
     }
   }
   for(const p of [a,d]){
     await p.waitForFunction(()=>weekState().carry===12)
     await p.evaluate(()=>voyageStep())
     await p.locator('#haul').click()
   }
   console.log('Twelve joint lifts OK')
   for(const p of [a,d])await p.locator('[data-job=bear]').click()
   for(let i=0;i<4;i++){
     for(const p of [a,d]){
       await p.waitForFunction(i=>+document.querySelector('#panel').dataset.rescue===i&&document.querySelector('#panel .eyebrow')?.textContent.endsWith('из 2'),i)
       await p.locator('.actions button').first().click()
     }
   }
   for(const p of [a,d])await p.waitForSelector('#invite')
   for(const p of [a,d,c])await p.locator('[data-job=sleep]').click()
   await a.waitForFunction(()=>document.querySelector('#supplies')?.textContent.includes('День 2'))
   await a.waitForFunction(()=>JSON.parse(localStorage.getItem('karelia.coop.v5')).day===2)
   await click(a,'Выйти из комнаты');await click(a,'Играть по сети')
   await click(a,'Продолжить неделю · день 2')
   await a.waitForFunction(()=>document.querySelector('#supplies')?.textContent.includes('День 2'))
   assert.notEqual(await a.locator('#invite').inputValue(),link)
   const download=a.waitForEvent('download')
   await click(a,'Сохранить в файл')
   const saveFile=await download
   await click(a,'Выйти из комнаты');await click(a,'Играть по сети')
   await a.locator('#readWeek').setInputFiles(await saveFile.path())
   await a.waitForFunction(()=>document.querySelector('#supplies')?.textContent.includes('День 2'))
   console.log('Cooperative rescue, new day and local resume, export and import OK')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
