const assert=require('node:assert/strict')
const model=require('esbuild').buildSync({entryPoints:['spinning.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text
const moduleData={exports:{}}
new Function('module',model)(moduleData)
const {Spin,catchSize,fishingBook,scoreFish}=moduleData.exports
let seed=53821
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
let regular=0,large=0
for(let i=0;i<20000;i++){
 const a=catchSize(false,random),b=catchSize(true,random)
 assert(a.name==='Окунь'&&a.grams>0&&a.grams<=1000)
 assert(b.name==='Щука'&&b.grams>0&&b.grams<=2500)
 if(a.grams>=350&&a.grams<=400)regular++
 if(a.grams>=700&&a.grams<=800)large++
}
assert(regular>large*2&&large>200)
const L=fishingBook(0),m=new Spin(L,0,random)
const tick=(sec,wind=false)=>{for(let i=0;i<Math.round(sec*50);i++)m.tick(.02,wind)}
m.press();tick(.75);m.release();tick(2)
assert(m.phase==='retrieve'&&m.depth>0&&m.dist>18)
m.school=[]
tick(13);for(let n=0;n<200&&m.phase==='retrieve';n++)tick(.02,true);assert.equal(m.phase,'snag')
tick(3);assert.equal(L.stock[0],1)
m.dist=24;m.strike({pike:false});tick(1.4);assert.equal(m.phase,'retrieve')
m.dist=28;m.strike({pike:true});m.press();m.hooked.grams=2400
L.brake=.96;tick(2,true);assert.equal(L.losses,2)
assert.equal(m.phase,'empty')
m.dist=24;m.strike({pike:false});m.press();m.hooked.grams=350;tick(6)
assert.equal(m.phase,'ready')
const tally=fishingBook(0)
scoreFish(tally,1,{grams:435});scoreFish(tally,1,{grams:300})
assert.deepEqual(tally.board[1],{n:2,total:735,best:435,cost:0,lost:0})
console.log('Spin: size distribution, casting, bottom contact, bite, break, slack, tally OK')

// A neighbour to the right casting in our direction. The same aim can fall
// short of the contact or cross it depending on range and the other angler.
const casting=require('esbuild').buildSync({entryPoints:['casting.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text
const geo={exports:{}}
new Function('module',casting)(geo)
const {seating,lineFrom,contact}=geo.exports
const pos={id:5,x:0,y:0},mate={id:0,x:2,y:0}
const neighbour=lineFrom(mate,0,20)
assert(!contact(lineFrom(pos,-.45,25),neighbour))
assert(!contact(lineFrom(pos,.03,7),neighbour))
assert(!contact(lineFrom(pos,.16,25),lineFrom(mate,0,0)))
const shared=contact(lineFrom(pos,.16,25),neighbour)
assert(shared.crossed&&shared.probability>.4&&shared.away===-1)
assert(contact(lineFrom(pos,.16,25),{...neighbour,casting:true}).probability>shared.probability)
for(let id=0;id<6;id++)for(const bow of [false,true]){
 const seats=seating(id,bow)
 assert.equal(new Set(seats.map(p=>p.id)).size,6)
 assert.equal(seats[0].id,id)
 assert.equal(seats[0].seat>2,bow)
}
function crossing(roll,brake=false){
 const model=new Spin(fishingBook(5),5,()=>roll)
 model.school=[]
 model.aim=.52;model.press()
 for(let n=0;n<40;n++)model.tick(.02,true)
 model.release()
 if(brake)model.press()
 for(let n=0;n<65;n++)model.tick(.02)
 return model
}
const crossed=crossing(.01)
assert.equal(crossed.phase,'tangle')
assert.equal(crossed.log.tangles,1)
assert.equal(crossed.knot.id,0)
const side=crossed.knot.away
for(let n=0;n<100;n++)crossed.tick(.02,false,-side)
assert.equal(crossed.knot.move,0)
for(let n=0;n<50;n++)crossed.tick(.02,false,side)
crossed.press()
assert.equal(crossed.phase,'retrieve')
assert.equal(crossed.log.freed,1)
assert.equal(crossed.log.losses,0)
const forced=crossing(.01)
for(let n=0;n<124;n++)forced.tick(.02,true)
assert.equal(forced.log.losses,1)
assert.equal(forced.phase,'ready')
const lucky=crossing(.99)
assert.equal(lucky.phase,'retrieve')
assert(crossing(.99,true).dist<lucky.dist*.5)
const aimed=new Spin(fishingBook(5),5,random)
aimed.aimAt(-5,21)
assert(Math.abs(aimed.forecast().player.tx+5)<.001)
assert(Math.abs(aimed.forecast().player.ty-21)<.001)
console.log('Casting: seats, wind, range, crossing, slack, untying, break and braking OK')

// New rig options must also be available on a save from before 1.7.
const old=fishingBook(5)
for(const field of ['gauge','leader','paint','mates','position','anchored'])delete old[field]
delete old.board[5].cost
const boat=new Spin(old,5,random)
assert.equal(old.board[5].cost,0)
assert.equal(boat.bed,'rock')
assert.equal(old.anchored,true)
const strength=boat.strength
old.gauge=0
assert(boat.strength<strength)
old.gauge=2;old.paint=2;old.mates=[1,4]
boat.updateLines()
assert.deepEqual(boat.station.slice(1,3).map(p=>p.id),[1,4])
assert.equal(new Set(boat.station.map(p=>p.id)).size,6)
assert(boat.strength>strength)
assert.equal(boat.bait.colour,moduleData.exports.colours[2][1])
assert.equal(moduleData.exports.rigName(old),'Mepps №4 · Медь')
assert(boat.soundDepth(14)<boat.soundDepth(24))
boat.tick(.05,false,1,false,1)
assert.deepEqual(boat.boat,{x:0,y:0})
const scared=boat.school[0]
Object.assign(scared,{x:0,y:5,z:1})
boat.helm()
boat.tick(.05,false,0,false,1)
assert.equal(scared.state,'flee')
for(let i=0;i<75;i++)boat.tick(.05,false,0,false,1)
assert(boat.boat.y>10&&boat.boat.y<13)
assert.equal(boat.bed,'rock')
boat.press()
const anchored={...boat.boat}
boat.tick(.05)
assert.deepEqual(boat.boat,anchored)
assert(!boat.motor&&old.anchored)
boat.anchor(false)
boat.tick(.05)
assert(boat.boat.x>anchored.x)
boat.helm()
for(let i=0;i<300;i++)boat.tick(.05,false,-1,false,-1)
assert.deepEqual(boat.boat,{x:-20,y:-16})
console.log('Lake: legacy save, depth, seating, rig, fright, engine, bounds, drift and anchor OK')

for(const leader of [0,1]){
 const log=fishingBook(2)
 log.leader=leader
 const spin=new Spin(log,2,()=>.01)
 const fish=spin.school.find(f=>f.pike)
 spin.underwater=true
 spin.dist=19;spin.strike(fish)
 assert(spin.underwaterActive)
 spin.press()
 assert.equal(spin.cut,!leader)
 spin.nextJump=.15
 for(let i=0;i<10;i++)spin.tick(.04)
 assert(spin.jump>0&&!spin.underwaterActive)
 for(let i=0;i<20;i++)spin.tick(.04)
 if(!leader){
   assert.equal(log.losses,1)
   assert.equal(log.board[2].cost,moduleData.exports.prices[0])
   assert.equal(spin.phase,'ready')
 }else{
   assert.equal(log.losses,0)
   assert.equal(spin.phase,'fight')
   assert(spin.underwaterActive)
   spin.phase='net';spin.fishSide=0;spin.press()
   assert.equal(spin.phase,'landed')
   assert(!spin.school.includes(fish))
 }
}
const hunt=new Spin(fishingBook(5),5,()=>0)
hunt.phase='retrieve';hunt.speed=1;hunt.dist=14;hunt.depth=1.48;hunt.checked=new Set()
const hunter=hunt.school[0]
const point=hunt.point()
Object.assign(hunter,{x:point.x,y:point.y+.55,z:hunt.depth})
hunt.school=[hunter]
hunt.tick(.02,true)
assert.equal(hunter.state,'follow')
for(let i=0;i<80&&hunt.phase==='retrieve';i++)hunt.tick(.02,true)
assert.equal(hunt.phase,'bite')
assert.equal(hunt.hooked,hunter.catch)
console.log('Fish: active pursuit, hit, leader, jump, loss price and landing OK')

function onWater(slot=0,arc=1,rate=1){
 const log=fishingBook(5)
 Object.assign(log,{slot,arc,rate})
 const m=new Spin(log,5,()=>.999)
 m.school=[];m.press()
 for(let n=0;n<40;n++)m.tick(.02,true)
 assert(m.flex<-.12)
 m.release()
 for(let n=0;n<80;n++)m.tick(.02)
 assert.equal(m.phase,'retrieve')
 assert(m.out>=m.dist&&Number.isFinite(m.belly))
 return m
}
const low=onWater(0,0),high=onWater(0,2)
assert(low.distance<high.distance&&low.duration<high.duration&&low.drift<high.drift)
const slow=onWater(0,1,0),quick=onWater(0,1,2)
for(let i=0;i<60;i++){slow.tick(.02,true);quick.tick(.02,true)}
assert(slow.dist>quick.dist&&quick.rotor>slow.rotor&&slow.depth>quick.depth)
const turns=[]
for(let j=0;j<4;j++){
 const m=onWater(j)
 for(let i=0;i<36;i++)m.tick(.02,true)
 turns.push(m.spin)
 const before=m.depth
 for(let i=0;i<18;i++)m.tick(.02,true,0,true)
 assert(m.depth<before||m.depth===.05)
}
assert.equal(new Set(turns).size,4)
function dragTest(brake){
 const m=onWater()
 m.log.brake=brake
 m.strike({pike:false,catch:{name:'Окунь',grams:880}});m.press()
 for(let i=0;i<16;i++)m.tick(.02,true)
 return m
}
const released=dragTest(.32),tight=dragTest(.94)
assert(released.spool<tight.spool&&released.dist>tight.dist&&released.tension<tight.tension)
console.log('Reel: trajectory, load, payout, pace, four lures and drag OK')
{
 const L=fishingBook(5);L.search=[];L.position={x:-10,y:-9}
 const m=new Spin(L,5,random,false)
 m.helm();m.anchor(true);m.press()
 assert.equal(m.phase,'ready');assert(!L.located)
 m.helm();m.boat.x=m.boat.y=0;m.anchor(true)
 assert.equal(L.located,2)
 m.press();assert.equal(m.phase,'charge')
 m.phase='fight';m.lost('Перетянул.')
 assert.equal(L.wear[1],35)
 L.spot=1;L.position={x:6,y:0}
 const shore=new Spin(L,5,random,false)
 shore.press();shore.power=1;shore.release()
 for(let i=0;i<60&&shore.phase==='flight';i++)shore.tick(.03)
 assert.equal(shore.snag,'ветка над водой')
 console.log('Anchor survey, gear wear and overhanging branches OK')
}
