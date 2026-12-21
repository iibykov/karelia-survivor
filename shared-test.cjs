const assert=require('node:assert/strict')
const week=require('./shared.cjs')
const r={code:'abcdefghijkL',seats:new Map()}
const make=(id,slot)=>({id,slot,socket:true,last:Date.now(),pose:{activity:slot<0?'camp':'fish',dx:1,dy:0}})
const a=make(5,0),b=make(2,1),c=make(1,-1)
for(const p of [a,b,c])r.seats.set(p.id,p)
const tick=()=>week.advance(r,r.last+100)
const act=(p,act,stage)=>week.action(r,p,{act,stage})
week.start(r)
tick()
const [boat]=r.week.boats
act(b,'engine');assert(!boat.motor)
b.pose.busy=true;act(a,'engine');assert(!boat.motor)
b.pose.busy=false;act(a,'engine');tick()
assert(boat.motor&&boat.x>0&&boat.fuel<100)
a.socket=false;tick()
assert(boat.captain===2&&boat.anchor&&!boat.motor)
a.socket=true
r.week.raw=1;act(c,'cook')
assert.equal(r.week.food,15);assert.equal(r.week.raw,0)
a.pose.activity=b.pose.activity='bear';a.slot=b.slot=-1
act(a,'together',0);tick();assert.equal(r.week.bear,0)
for(let i=0;i<4;i++){act(a,'together',i);act(b,'together',i);tick()}
assert.equal(r.score[5].bear,1);assert.equal(r.score[1].bear,0)
a.pose.activity=b.pose.activity='camp'
act(a,'sleep');act(b,'sleep');tick();assert.equal(r.week.day,1)
act(c,'sleep');tick();assert.equal(r.week.day,2)
const save=JSON.parse(JSON.stringify({...r.week,score:r.score}))
week.start(r,save)
assert.equal(r.week.day,2);assert.equal(r.score[1].cook,1);assert.equal(r.week.food,15)
for(let i=2;i<=7;i++){for(const p of [a,b,c])act(p,'sleep');tick()}
assert(r.week.done&&r.week.day===7)
week.start(r,{v:5,day:1000,trip:'<b>',food:'fish',log:[{act:'<i>'}]})
assert.equal(r.week.day,7);assert.equal(r.week.food,10);assert.equal(r.week.trip,r.code);assert.equal(r.week.log.length,0)
console.log('Crew, helm, vote, stores, bear, restore, seven nights OK')
