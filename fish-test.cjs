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
