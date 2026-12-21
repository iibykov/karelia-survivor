const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')

// Compile the driver only in memory. It never ships in the offline game.
function playWeek(id){
 prefs.player=id;title()
 prefs.sound=false
 const clickFirst=()=>document.querySelector('.actions button').click()
 const fail=why=>{throw Error(why+' '+JSON.stringify([mode,stage(),state]))}
 drive()
 for(let n=0;n<900&&journey;n++){
   dt=.04
   const pit=ruts[journey.i]
   if(pit)journey.lane=pit[0]
   driveTick()
 }
 if(journey||!document.querySelector('#panel').textContent.includes('7 из 7'))fail('road')
 clickFirst()
 clickFirst()
 const actors=new Set([hero,...friends.map(f=>f.m)])
 if(actors.size!==6||hero!==crew[id].m)fail('cast')
 let topics=0
 for(const f of friends){
   if(!greetings[f.id][id])fail('greeting')
   for(let topic=0;topic<stories[f.id].length;topic++){
     for(let reply=0;reply<2;reply++){
       talkTo(f)
       document.querySelectorAll('.actions button')[topic].click()
       document.querySelectorAll('.actions button')[reply].click()
       if(!document.querySelector('.speech')||document.querySelector('#panel').textContent.includes('undefined'))fail('dialogue')
       document.querySelector('.actions button:last-child').click()
       topics++
     }
   }
 }
 let visits=Array(7).fill(0),rounds=0
 for(let j=0;j<175;j++){
   if(mode==='finish')return {visits,rounds,topics}
   if(mode==='tackle'){
     const first=document.querySelector('.actions button')
     if(!first||first.disabled)fail('tackle')
     first.click()
     continue
   }
   if(mode==='minigame'){
     rounds++
     let n=0
     while(mode==='minigame'&&n++<9000){
       dt=.04;t+=dt
       keys={}
       if(match.carry&&D(trail[8])<2)interact()
       if(match.balance){
         const v=match.lean+match.vel*.43
         if(v>.08)keys.ArrowLeft=1
         if(v<-.08)keys.ArrowRight=1
       }
       if(match.phase==='tangle')keys[match.knot.away===1?'ArrowRight':'ArrowLeft']=1
       tickRound()
       if(n%35===3)stepScene()
       if(!match||match.balance)continue
       if(match.shoot){
         if(!match.flight&&cans.some((can,i)=>!match.down[i]&&Math.abs(match.aim+match.drift-can.position.x)<.15))interact()
       }else if(match.fish){
         const m=match
         if(m.phase==='ready'){m.aim=0;angling.release();angling.press()}
         if(m.phase==='tangle'){
           angling.release()
           if(m.knot.move>=1)angling.press()
         }
         if(m.phase==='charge'&&m.power>.74)angling.release()
         if(m.phase==='retrieve'||m.phase==='fight'){
           const wind=m.phase==='retrieve'?m.depth>Math.min(1.62,m.bottom-.34):m.tension<.65
           if(wind)angling.press();else angling.release()
         }
         if(m.phase==='bite'&&m.timer>.42||m.phase==='snag'&&m.timer>.5||m.phase==='net'&&Math.abs(m.fishSide)<.27){
           angling.release();angling.press();angling.release()
         }
       }else if(Math.abs(match.value-match.center)<.112)interact()
     }
     keys={}
     if(n>=9000)fail('mini')
     continue
   }
   if(mode==='story'){
     if(document.querySelector('.undergrowth')){
       const find=selector=>document.querySelector('.undergrowth '+selector+':enabled')
       find('.needle').click()
       if(!document.querySelector('#basket').textContent.includes('Мусор 1'))fail('sorting')
       clickFirst()
       for(let k=0;k<3&&document.querySelector('.undergrowth');k++){
         document.querySelectorAll('#plots button')[k].click()
         while(mode==='story'&&find('.leaf'))find('.leaf').click()
         while(mode==='story'&&(find('.cap')||find('.bluefruit')))(find('.cap')||find('.bluefruit')).click()
       }
       if(document.querySelector('.undergrowth'))fail('foraging')
       continue
     }
     if(document.querySelector('#company')){
       document.querySelectorAll('#company button').forEach(b=>{for(let k=0;k<3;k++)b.click()})
       continue
     }
     if(document.querySelector('#kettle')){
       for(const name of ['Подложить','Подложить','Картошка','Лисички','Развеять дым','Дать покипеть','Дать покипеть','Подложить','Дать покипеть','Дать покипеть','Дать покипеть','Соль и укроп']){
         Array.from(document.querySelectorAll('.ingredients button')).find(b=>b.textContent===name).click()
       }
       if(!state.soup)fail('cooking')
       continue
     }
     const btns=document.querySelectorAll('.actions button')
     btns[btns.length>1&&(at(1,2)||at(6,1))?1:0].click()
     continue
   }
   if(mode==='vignette'&&['nightA','nightB'].includes(cut)){
     if(cut!==(roomB(id)?'nightB':'nightA'))fail('wrong bunks')
     stepScene()
     if(crew.filter(c=>c.m.visible).length!==(roomB(id)?2:4))fail('wrong roommates')
     clickFirst();continue
   }
   if(mode!=='play')fail('mode')
   if(state.player!==id)fail('role changed')
   if(state.day>0&&state.stage===0){
     if(state.yesterday?.day!==state.day-1||!state.bonds?.[friends[0].id])fail('memory')
     talkTo(friends[0])
     const yesterday=Array.from(document.querySelectorAll('.actions button')).find(b=>b.textContent==='Помнишь вчера?')
     if(!yesterday)fail('recall')
     yesterday.click()
     if(!document.querySelector('.speech')||document.querySelector('#panel').textContent.includes('undefined'))fail('memory panel')
     document.querySelector('.actions button:last-child').click()
   }
   if(state.stage>days[state.day].length&&stage()[0]!==room(id))fail('wrong cabin')
   const p=target()
   if(D(p)>radius())navigate()
   let n=0
   while(auto&&n++<3000){
     dt=.044;t+=dt;move()
     if(!Number.isFinite(state.x+state.z))fail('NaN')
   }
   if(n>=3000||D(p)>radius())fail('stuck')
   stepScene();updateHud()
   visits[state.day]++
   interact()
 }
 fail('loop')
}

function testTour(){
 prefs.easy=false;prefs.sound=false
 const saved=localStorage.getItem('shal6save')
 title();rangeMenu()
 const advance=()=>document.querySelector('.actions button').click()
 const step=()=>{dt=.033;t+=dt;tickRound()}
 advance()
 const g=match.tour
 for(let rack=0;rack<3;rack++){
   for(let i=0;i<3;i++){
     g.press()
     for(let j=0;j<27;j++)step()
     const target=g.target(i,g.time+g.flightTime)
     g.aim(target.x-g.drift,target.y+g.drop)
     g.release()
     stepScene()
     for(let k=0;k<20&&g.shot;k++)step()
     if(g.hits!==rack*3+i+1)throw Error('range impact')
   }
   if(mode!=='range')throw Error('range stage')
   if(rack<2)advance()
 }
 if(g.best!==9||g.ammo!==5||read(personalBest(),0)!==g.score)throw Error('range score')
 advance()
 for(let n=0;n<14;n++){
   const round=match.tour
   round.aim(-2.2,-.49);round.press();round.release()
   for(let k=0;k<20&&round.shot;k++)step()
 }
 if(mode!=='range'||!document.querySelector('#panel').textContent.includes('Камешки кончились'))throw Error('range ammo')
 if(localStorage.getItem('shal6save')!==saved)throw Error('range save')
 title()
 return g.score
}

function testFishing(){
 const saved=localStorage.getItem('shal6save')
 prefs.player=5;prefs.sound=false
 const click=selector=>document.querySelector(selector).click()
 const advance=()=>click('.actions button')
 const step=()=>{dt=.04;t+=dt;tickRound()}
 weekend()
 click('#rig')
 click('[data-opt="paint"][data-value="2"]')
 click('[data-opt="gauge"][data-value="2"]')
 click('[data-opt="leader"][data-value="1"]')
 advance()
 click('#mates')
 const alternate=+document.querySelector('[data-mate]').dataset.mate
 click('[data-mate]')
 advance()
 advance()
 const m=match
 click('#arc');click('#pace')
 if(m.log.arc!==2||m.log.rate!==2)throw Error('spinning controls')
 for(let j=0;j<2;j++){click('#arc');click('#pace')}
 if(m.log.paint!==2||m.log.gauge!==2||!m.log.leader||m.station[1].id!==alternate)throw Error('tackle')
 click('#helm')
 keys={KeyW:true}
 for(let i=0;i<20;i++)step()
 stepScene();keys={}
 if(m.boat.y<=0||document.querySelector('#sonar').hidden)throw Error('motor map')
 angling.press()
 if(!m.log.anchored||m.motor)throw Error('anchor')
 click('#dive')
 angling.press()
 for(let i=0;i<50;i++){if(i===19)angling.release();step()}
 if(!m.underwaterActive||!read('dive',false))throw Error('camera')
 drawUnder(renderer,m,camera.aspect)
 const pike=m.school.find(f=>f.pike)
 m.strike(pike)
 for(const age of [0,.067,.25]){
   m.timer=age;drawUnder(renderer,m,camera.aspect)
 }
 angling.press();angling.release();m.nextJump=0;step()
 if(!m.jump||m.underwaterActive)throw Error('jump')
 stepScene()
 m.phase='net';m.fishSide=0;angling.press();step()
 if(mode!=='tackle'||m.log.records.length!==1||m.log.board[m.id].best!==pike.catch.grams)throw Error('results')
 for(const sort of ['n','cost','best','total']){
   click('[data-rank="'+sort+'"]')
   if(document.querySelectorAll('.ranking span').length!==6||!document.querySelector('.ranking .mine'))throw Error('rank')
 }
 const action=label=>Array.from(document.querySelectorAll('.actions button')).find(b=>b.textContent===label).click()
 action('Открытка с уловом')
 const src=document.querySelector('#trophy').src
 if(!src.startsWith('data:image/jpeg')||src.length<45000)throw Error('card')
 action('Назад');action('Ещё заброс')
 if(match.phase!=='ready'||!match.underwater)throw Error('next cast')
 click('#dive');angling.quit()
 if(localStorage.getItem('shal6save')!==saved)throw Error('week overwritten')
}

function testOlympiad(){
 const previous=localStorage.getItem('shal6save')
 prefs.player=5;prefs.sound=false;prefs.easy=false
 const click=s=>document.querySelector(s).click(),first=()=>click('.actions button')
 const fail=msg=>{throw Error(msg+' '+mode+' '+document.querySelector('#panel').textContent.slice(0,200))}
 const output=[]
 const tick=()=>{dt=.04;t+=dt;tickRound()}
 title();sports.open()
 if(document.querySelectorAll('[data-game]').length!==6)fail('games')
 first();click('[data-entry="1"]');first()
 if(read('gamesCup',null).ids.join()!=='5,1')fail('lineup')
 for(const game of ['sup','skip','range','safe','spin','tow']){
   for(const id of [5,1]){
     first()
     if(state.cup!==game||state.player!==id)fail('wrong game or player')
     const start=state
     let n=0
     do{
       if(mode==='tackle'){first();continue}
       const m=match
       if(!m)fail('early finish')
       keys={}
       if(m.skip){
         const g=m.skip
         if(g.phase==='ready'){g.angle=[0,-2,2][g.throws.length];interact()}
         if(g.phase==='draw'&&g.force>.955)g.release()
       }else if(m.tour){
         const g=m.tour
         if(!g.shot){
           if(!g.held)g.press()
           if(g.draw>1){
             const target=g.target(g.fallen.findIndex(f=>!f),g.time+g.flightTime)
             g.aim(target.x-g.drift,target.y+g.drop)
             g.release()
           }
         }
       }else if(m.fish){
         if(m.phase==='ready'){angling.release();angling.press()}
         if(m.phase==='charge'&&m.power>.74)angling.release()
         if(m.phase==='tangle'){
           angling.release();keys[m.knot.away>0?'ArrowRight':'ArrowLeft']=1
           if(m.knot.move>=1)angling.press()
         }
         if(m.phase==='retrieve'||m.phase==='fight'){
           if(m.phase==='retrieve'?m.depth>Math.min(1.62,m.bottom-.34):m.tension<.65)angling.press()
           else angling.release()
         }
         if(m.phase==='bite'||m.phase==='snag'&&m.timer>.5||m.phase==='net'&&Math.abs(m.fishSide)<.27){
           angling.release();angling.press();angling.release()
         }
       }else{
         const v=m.lean+m.vel*.43
         if(v>.08)keys.ArrowLeft=1
         if(v<-.08)keys.ArrowRight=1
         if(m.warning||m.tug&&m.pull<.54)keys.KeyE=1
         if(m.carry&&!document.querySelector('#hoist').hidden&&!m.rest)interact()
         if(m.sup&&m.arrivals<6&&m.stay>0)fail('early timer')
       }
       tick()
       if(n%85===0)stepScene()
     }while(mode!=='sports'&&++n<9000)
     if(mode!=='sports')fail('sport stuck '+game)
     const summary=document.querySelector('#panel h2').textContent
     const points=Number(summary.split(' · ').pop())
     if(!Number.isFinite(points)||points>1000||points<0)fail('invalid score')
     if(game==='sup'&&points<900||game==='range'&&points!==1000||game==='skip'&&points<800||game==='safe'&&points<700||game==='tow'&&points<700)fail('score '+game)
     if(game==='spin'&&start.afterFish.casts!==3)fail('cast limit')
     output.push([game,id,points])
     if(game==='sup'&&id===5){
       title();sports.open();first()
     }else first()
   }
 }
 if(!document.querySelector('.podium')||read('gamesCup',null)||!read('games',{}).all)fail('podium')
 const table=document.querySelector('.cupScores').textContent
 title();sports.open()
 Array.from(document.querySelectorAll('.actions button')).find(b=>b.textContent==='Итоги кубка').click()
 if(document.querySelector('.cupScores').textContent!==table)fail('results missing')
 if(previous!==localStorage.getItem('shal6save'))fail('campaign was overwritten')
 sports.open();click('[data-game="0"]');first()
 for(let n=0;n<750&&match;n++){keys={};tick()}
 if(mode!=='sports'||!document.querySelector('#panel').textContent.includes('Падений 2'))fail('fall limit')
 sports.open();click('[data-game="3"]');first();cancelRound()
 if(mode!=='sports'||document.querySelectorAll('[data-game]').length!==6)fail('exit')
 title()
 return output
}

function testWild(){
 const before=localStorage.getItem('shal6save')
 prefs.player=5;prefs.sound=false
 const check=(v,why)=>{if(!v)throw Error(why+' '+mode+' '+JSON.stringify([state.x,state.z,state.wild?.mark,state.wild&&life.near()]))}
 const label=text=>{
   const b=[...document.querySelectorAll('#panel button')].find(e=>e.textContent.startsWith(text))
   check(b,'no button '+text+' '+document.querySelector('#panel').textContent);b.click()
 }
 const go=k=>{
   life.map()
   document.querySelector('[data-way="'+k+'"]').click()
   let n=0
   while(auto&&n++<3500){dt=.05;t+=dt;move();life.tick(dt)}
   check(n<3500&&life.near()===k,'route '+k)
   stepScene();updateHud()
   if(mode==='play')interact()
 }
 const beforePreview=JSON.stringify(localStorage)
 for(const id of [6,7,8]){
   detail(id)
   check(mode==='detail','inspection')
   if(id===6){
     let paws=0
     dog.traverse(o=>{if(o.name==='paw')paws++})
     check(paws===4,'dog limbs')
     label('Позвать')
   }
   for(const time of [1,3.8,4.1,5.7]){
     if(id>6)label('Приманка')
     detailTime=time;showDetail()
   }
   label('Ближе');showDetail()
 }
 label('Назад')
 check(JSON.stringify(localStorage)===beforePreview,'inspection changed a save')
 for(const pike of [false,true]){
   const f=fishModel(pike),g=f.geometry
   check(f.material.map.image.naturalWidth===1536,'missing scales')
   check(g.morphAttributes.position.length===4,'fish motion')
   for(const attr of [...Object.values(g.attributes),...g.morphAttributes.position]){
     check(attr.array.every(Number.isFinite),'broken fin')
   }
 }
 if(illustrated){
   const geometries=new Set()
   for(const person of crew){
     const {head,elbows,hands,spine,tool}=person.m.userData
     const rig=person.m.userData
     for(let i=1;i<=2;i++){
       outerwear(rig,i)
       check(rig.layers[i-1].length&&rig.layers[i-1].every(m=>m.visible),'wardrobe')
     }
     outerwear(rig,0)
     check(rig.elbows.every(arm=>arm.getObjectByName('grip').geometry.attributes.position.count>1500),'anatomical hand')
     check(rig.ankles?.length===2,'ankle hierarchy')
     for(let frame=0;frame<24;frame++){
       pose(rig,frame/12,frame*Math.PI/12,1)
       person.m.updateMatrixWorld(true)
       for(const bone of [...rig.ankles,...elbows])check(bone.matrixWorld.elements.every(Number.isFinite),'walking transform')
     }
     check(elbows.length===2&&elbows.every((bone,i)=>bone.parent===hands[i]),'elbow hierarchy')
     check(tool.parent===elbows[1]&&head.parent.parent===spine,'equipment and neck attachment')
     let neck=false
     const arms=new Set()
     person.m.traverse(o=>{
       if(!o.isSkinnedMesh)return
       const {skinWeight:w,skinIndex:index,position,uv}=o.geometry.attributes
       check(position.array.every(Number.isFinite)&&uv.array.every(v=>v>=0&&v<=1),'body surface')
       const bones=o.skeleton.bones
       for(let i=0;i<w.count;i++){
         const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)
         check(Math.abs(total-1)<1e-5,'skin weights')
         if(w.getY(i)<=.05||w.getY(i)>=.95)continue
         const pair=[bones[index.getX(i)],bones[index.getY(i)]]
         if(pair.includes(head)&&pair.includes(head.parent))neck=true
         for(let j=0;j<2;j++)if(pair.includes(hands[j])&&pair.includes(elbows[j]))arms.add(j)
       }
     })
     check(neck&&arms.size===2,'blended neck and elbows '+person.id)
     if(person.id===0){
       for(const arm of elbows){
         const grip=arm.getObjectByName('grip')
         check(arm.getObjectByName('wrist')?.isBone&&grip?.skeleton.bones.length===15,'trail skeleton')
         check(grip.geometry.morphAttributes.position[0].array.some(v=>Math.abs(v)>.025),'open hand')
       }
       for(const name of ['sweater','cuffs']){
         const cloth=rig.body.getObjectByName(name)
         check(cloth.morphTargetInfluences.length===2&&cloth.morphTargetInfluences.every(Number.isFinite),'moving fabric')
       }
       const hair=head.getObjectByName('groom')
       check(hair.geometry.attributes.position.count>20000,'portrait strands')
       expression(head,.18,.81,.45)
       check(hair.morphTargetInfluences.join(',')==='0.18,0.81,0.45,0.4','facial hair motion')
       if(boatTake){
         check(boatTake.length>140&&boatTake.every(row=>row.length===15&&row.every(Number.isFinite)),'recorded take')
         const joints=[rig.spine,head,...hands,...elbows,...elbows.map(b=>b.getObjectByName('wrist'))]
         let previous,peak=0,low=2,high=0
         for(let frame=0;frame<280;frame++){
           boatGesture(rig,frame/24,boatTake)
           person.m.updateMatrixWorld(true)
           const angles=joints.map(j=>j.quaternion.clone())
           if(previous)angles.forEach((a,i)=>{peak=Math.max(peak,a.angleTo(previous[i]))})
           previous=angles
           const point=person.m.worldToLocal(joints[6].getWorldPosition(new T.Vector3()))
           low=Math.min(low,point.y);high=Math.max(high,point.y)
           for(const name of ['sleeve0','sleeve1','jersey']){
             const weight=rig.body.getObjectByName(name).morphTargetInfluences[0]
             check(weight>=0&&weight<=1,'fabric motion')
           }
         }
         check(peak<.48&&low<1.01&&high>1.3,'wrist travel and continuity '+[low,high,peak])
         pose(rig,13)
         campGesture(rig,13,.13,boatTake)
         check(rig.head.quaternion.toArray().every(Number.isFinite),'camp gesture')
       }
       if(lakeTake){
         detail(0,3)
         for(let j=0;j<lakeTake.length;j++){
           seatedTake(rig,j/15,lakeTake)
           check(head.quaternion.toArray().every(Number.isFinite)&&head.children[0].morphTargetInfluences.every(Number.isFinite),'lake gesture')
         }
         showDetail()
         check(seat.visible&&rig.body.getObjectByName('jersey').indigo,'lake take')
         label('Назад')
       }
       detail(0)
       label('Руки в боки');showDetail()
       check(!tool.visible&&detailPose===1,'akimbo')
       label('Сковорода');label('Ближе');detailTime=1.98;showDetail()
       check(tool.visible&&tool.getObjectByName('supper').position.z>.04,'skillet toss')
       label('В движении');showDetail()
       check(!tool.visible&&detailPose===0&&detailAction,'walk')
       label('Назад')
     }
     const {geometry:surface}=head.getObjectByName('portrait')
     // Exclude the displacement envelopes of the facial morph targets.
     const bounds=new T.Box3().setFromBufferAttribute(surface.attributes.position)
     const headHeight=(bounds.max.y-bounds.min.y)*head.scale.y
     check(headHeight>.235&&headHeight<.28,'head proportions '+person.id+' '+headHeight)
     const {geometry:g,material,morphTargetInfluences:weights}=head.getObjectByName('portrait')
     geometries.add(g)
     check(material.map.image?.naturalWidth===1536,'missing portrait texture')
     for(const attr of [...Object.values(g.attributes),...g.morphAttributes.position]){
       check(attr.count===g.attributes.position.count&&attr.array.every(Number.isFinite),'broken portrait mesh')
     }
     for(const key of ['uv','scalp','cheek'])check(g.attributes[key].array.every(v=>v>=0&&v<=1),'atlas coordinates '+key)
     expression(head,.5,.75,.25)
     check(weights.slice(0,3).join(',')==='0.5,0.75,0.25','expression controls')
     expression(head,0)
     check(portrait(person,1.56).length>30000,'side render')
     check(portrait(person,.1,true).length>30000,'standing pose')
     studioModels[person.id].traverse(o=>{
       if(o.isSkinnedMesh)check(o.skeleton.bones.every(b=>studioModels[person.id].getObjectById(b.id)===b),'preview skeleton isolation')
     })
   }
   check(geometries.size===6,'each character needs a separate head')
 }
 title();label('Свободное выживание');label('Встать')
 let a=state.wild
 a.seed=0
 go('table');label('Укрыть');label('Накрыть')
 check(a.covered&&a.totals.meals===1&&a.bag.food===0,'meal')
 life.team();document.querySelector('[data-id="1"]').click()
 label('Попросить');label('добыть рыбу')
 life.talk(1);label('Дождаться')
 check(a.bag.fish===2&&a.bonds[1]===1,'job')
 life.talk(0);label('Взять с собой')
 go('fire');label(a.fire?'Подложить':'Разжечь')
 go('table');label('Приготовить');document.querySelector('[data-dish="0"]').click()
 check(a.album[0]&&a.bag.food===8,'cooking')
 label('Дальше')
 go('car')
 for(let j=0;j<6&&!a.today.car;j++)document.querySelector('.actions button').click()
 check(a.today.checked.length===6&&a.bag.bar===1,'car search')
 label('Приберечь');life.bag();label('Поделить')
 document.querySelectorAll('#company button').forEach(b=>{for(let k=0;k<3;k++)b.click()})
 check(a.album[5]&&!a.bag.bar,'picnic')
 label('Дальше')
 go('wood')
 go('mush')
 const collect=()=>{
   const find=key=>document.querySelector('.undergrowth '+key+':enabled')
   for(let j=0;j<3&&mode==='story';j++){
     document.querySelectorAll('#plots button')[j].click()
     while(mode==='story'&&find('.leaf'))find('.leaf').click()
     while(mode==='story'&&(find('.cap')||find('.bluefruit')))(find('.cap')||find('.bluefruit')).click()
   }
 }
 collect();check(a.bag.mush,'mushrooms')
 life.talk(2);if(a.work[2])label('Дождаться')
 label('Взять с собой');go('fruit');collect()
 check(a.album[2]&&a.bag.fruit,'fruit');label('Дальше')
 go('range');check(match.shoot,'sling');cancelRound()
 go('pier');label('Набрать')
 go('fire');label(a.fire?'Подложить':'Разжечь');label('Вскипятить')
 check(a.bag.water>4,'boil')
 go('pier');label('Выйти')
 go('lake1');label('Достать');label('К забросу')
 check(match.site===1,'spot');angling.quit()
 go('lake2');label('Искать')
 go('lake0');label('Достать');label('К забросу')
 const m=match,fish=a.bag.fish
 m.strike(m.school[0]);angling.press();angling.release()
 m.phase='net';m.fishSide=0;angling.press();tickRound()
 check(mode==='tackle','weigh');label('Завершить ловлю')
 check(a.bag.fish===fish+1,'fish settlement')
 interact();label('Достать');angling.quit()
 check(a.bag.fish===fish+1,'double counted catch')
 go('sup');check(match.sup,'paddle');stepScene();cancelRound()
 go('home');check(!state.aboard&&!a.today.raid,'covered food')
 go('bed');label('Спать');check(a.day===2,'night');label('Проснуться')
 go('table');label('Снять крышку')
 go('pier');label('Выйти')
 resume();life.tick(50);check(a.mess,'crows')
 pause();label('Главное меню');life.menu();label('Продолжить')
 a=state.wild
 check(a.mess&&a.day===2&&state.aboard&&a.album[0]&&a.album[2]&&a.album[5],'continue')
 life.tick(1200)
 check(!state.aboard&&a.day===3&&a.power>0,'rescue')
 // Exercise all six journal entries and cross the one-week boundary.
 life.talk(3);if(a.work[3])label('Дождаться')
 label('Взять с собой')
 go('range')
 for(let j=0;j<3;j++){
   shoot(cans[j].position.x-match.drift,Y+1.6+match.drop)
   for(let step=0;step<40&&match?.flight;step++){t+=.05;tickRound()}
 }
 check(a.album[3],'range story');label('Дальше')
 life.talk(1);if(a.work[1])label('Дождаться')
 label('Взять с собой');go('pier');label('Выйти');go('lake0');label('Достать');label('К забросу')
 match.strike(match.school[0]);angling.press();angling.release()
 match.phase='net';match.fishSide=0;angling.press();tickRound()
 label('Завершить ловлю')
 check(a.album[1],'lake story');label('Дальше');go('home')
 life.talk(4);if(a.work[4])label('Дождаться')
 label('Взять с собой')
 life.tick((1201-a.time)/1.65)
 go('fire');label(a.fire?'Подложить':'Разжечь');label('Посидеть')
 check(a.album[4]&&document.querySelector('#panel h2').textContent==='Вся компания!','all stories')
 label('Дальше')
 for(let i=0;i<5;i++){
   go('bed');label('Спать')
   if(a.day===8)check(a.recap?.week===1&&a.recap.results.length>0&&document.querySelector('#panel').innerText.includes('Кто отличился'),'weekly awards')
   label('Проснуться')
 }
 check(a.day===8&&a.journal.length===7,'free play after a week')
 go('pine');stepScene()
 label('Прислушаться');stepScene()
 check(bear.visible,'bear sighting')
 label('Окликнуть');label('Отходить');stepScene()
 label('Бросить');label('Подать')
 t=cutAt+.48;stepScene();label('Тянуть')
 check(document.querySelector('#rescueDial'),'pull retry')
 t=cutAt+Math.PI/3.2;label('Тянуть');label('Переставить')
 check(a.parked&&a.woods==='cup','creek')
 stopAuto();go('car');stepScene()
 check(carBlock.x===-7&&pickup.position.z===8,'parked')
 label('Потом');go('fire');label('Собраться');stepScene()
 label('Дать слово');label('Вернуть')
 go('bed');label('Болтать');stepScene()
 document.querySelector('.actions button').click()
 label('Договорить')
 check(a.day===9&&a.journal[0].late&&a.journal[0].hours===4&&a.today.buddy,'night talk')
 label('Проснуться')
 go('pine');label('Прислушаться');label('Свистнуть');label('Обойти')
 check(a.woods==='detour','saved cup')
 label('Назад пешком');stopAuto()
 go('table');if(a.mess)label('Убрать')
 if(a.covered)label('Снять')
 label('Оставить Тайгу')
 a.bag.food=6;a.exposed=0
 go('pier');label('Выйти');resume();life.tick(41)
 check(!a.today.guard&&!a.today.raid&&!a.mess,'guard')
 life.tick(43)
 check(a.mess&&a.today.raid,'second raid')
 check(before===localStorage.getItem('shal6save'),'wild save isolation')
 title()
 return a.totals
}

async function main(){
 const source=fs.readFileSync('game.js','utf8')+'\nwindow.playWeek='+playWeek.toString()+'\nwindow.testTour='+testTour.toString()+'\nwindow.testFishing='+testFishing.toString()+'\nwindow.testOlympiad='+testOlympiad.toString()+'\nwindow.testWild='+testWild.toString()
 const js=require('esbuild').buildSync({loader:{'.png':'dataurl'},define:require('./local-art.cjs'),stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text
 const html=fs.readFileSync('index.html','utf8').replace('/*BUNDLE*/',()=>js.replace(/<\/script/gi,'<\\/script'))
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
   headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try {
   const page=await browser.newPage({viewport:{width:980,height:622}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await page.route('https://game.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
   await page.goto('https://game.test/')
   await page.waitForSelector('#panel h1')
   console.log('Free survival: routing, chores, recipes, boat, fishing, rescue, save isolation',await page.evaluate(()=>window.testWild()))
   await page.evaluate(()=>window.testFishing())
   assert.deepEqual(errors,[])
   console.log('Fishing UI: rig, crew, helm, sonar, underwater rendering, leap, rankings, JPEG and save isolation OK')
   console.log('Olympiad: two players, 12 starts, resume, podium, falls, exit',await page.evaluate(()=>window.testOlympiad()))
   assert.deepEqual(errors,[])
   console.log('Range: nine centres, record, empty pouch, save isolation',await page.evaluate(()=>window.testTour()))
   for(let id=0;id<6;id++){
     const result=await page.evaluate(id=>window.playWeek(id),id)
     assert.deepEqual(result.visits,[5,8,6,8,6,6,5])
     assert.equal(result.rounds,7)
     assert.ok(result.topics>=30)
     assert.deepEqual(errors,[])
     console.log('Character',id,'completed 7 days and',result.topics,'conversation branches')
   }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
