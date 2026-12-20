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
tick(13);tick(1.6,true);assert.equal(m.phase,'snag')
tick(3);assert.equal(L.stock[0],1)
m.dist=24;m.strike({pike:false});tick(1.4);assert.equal(m.phase,'retrieve')
m.dist=28;m.strike({pike:true});m.press();m.hooked.grams=2400
L.brake=.96;tick(2,true);assert.equal(L.losses,2)
assert.equal(m.phase,'empty')
m.dist=24;m.strike({pike:false});m.press();m.hooked.grams=350;tick(6)
assert.equal(m.phase,'ready')
scoreFish(L,1,{grams:435});assert.equal(L.board[1].best,435)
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
