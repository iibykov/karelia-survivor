import {Vector3,Mesh,BoxGeometry,MeshStandardMaterial,Group} from 'three'
const {sin,cos,min,max}=Math
export function boatTrip({scene,crew,boat,tow,title,animate,canvas,land,network,disembark}){
 let speed=0,target=1,angle=2.28,elev=.355,cam=0,large=true,drag=null,storm=false
 let fuel=100,running=true,tied=false,people=3,gear=2,standing=false,seat=0,broken=false,distance=0,warning='',daylight=0
 const dock=new Group()
 scene.add(dock);dock.position.set(-142,0,-41);dock.visible=false
 const line=new Mesh(new BoxGeometry(.028,.028,1.48),new MeshStandardMaterial({color:0xe9c999}))
 line.position.set(.9,.586,1.32);line.rotation.y=-.67;dock.add(line)
 const planks=new MeshStandardMaterial({color:0x887150})
 for(let i=0;i<32;i++){
   const m=new Mesh(new BoxGeometry(.31,.1,1.58),planks)
   m.position.set(i*.327,.42,0);dock.add(m)
 }
 for(let i=0;i<5;i++)for(let side of [-1,1]){
   const m=new Mesh(new BoxGeometry(.14,1.49,.14),planks)
   m.position.set(i*2.52,.23,side*.73);dock.add(m)
 }
 const box=document.createElement('div')
 box.id='helmsman';box.hidden=true
 box.innerHTML='<header><small>Шалозеро　 /　 По озеру</small><b></b><span></span></header><nav></nav><canvas width="170" height="164"></canvas>'
 document.body.append(box)
 const btn=(name,action)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>action(b)
   box.querySelector('nav').append(b)
   return b
 }
 let turn=0,online=false,team=[],flood=0,pull=-1,starter=0
 const pool=new Mesh(new BoxGeometry(1.19,.018,2.52),new MeshStandardMaterial({color:0x719ba1,transparent:true,opacity:.61,roughness:.16}))
 const cord=new Mesh(new BoxGeometry(.014,.014,1),new MeshStandardMaterial({color:0xe9dfbd}))
 scene.add(pool,cord);pool.visible=cord.visible=false
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
 if(touch)for(const side of [-1,1]){
   const b=document.createElement('button')
   b.textContent=side<0?'▶':'◀'
   b.setAttribute('aria-label',side<0?'Руль вправо':'Руль влево')
   b.className='rudder';b.style[side<0?'right':'left']='12px'
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);turn=side}
   b.onlostpointercapture=()=>turn=0
   box.append(b)
 }
 const power=btn('Сбросить газ',()=>{if(online)return network.act('gear');if(running&&!tied){gear=gear===2?0:gear+1;target=[0,.36,1][gear]}labels()})
 const swap=btn('Малый Чих-Пых',()=>{large=!large;labels()})
 const view=btn('Вид · Мотор',()=>{cam=(cam+1)%4;angle=[2.28,3.8,0,Math.PI][cam];labels()})
 const skies=btn('Ливень',()=>{storm=!storm;labels()})
 const motor=btn('Заглушить',()=>{
   if(running){running=false;gear=target=0;pull=-1}
   else if(pull<0)pull=0
   else if(pull>.32&&pull<.91){running=true;gear=1;target=.36;pull=-1;starter=.55}
   else pull=0
   labels()
 })
 const cargo=btn('Экипаж',()=>{people=people%3+1;labels()})
 const position=btn('Сменить место',()=>{if(speed<.15){seat=(seat+1)%3;standing=false;labels()}})
 const stand=btn('Встать',()=>{if(speed<.15){standing=!standing;labels()}})
 const light=btn('Закат',()=>{daylight=(daylight+1)%3;labels()})
 let shipState
 const moor=btn('К причалу',()=>{
   pull=-1
   if(tied){tied=false;running=true;gear=1;target=.36}
   else if(distance<6&&speed<.16){
     tied=true;fuel=100;target=speed=gear=0;running=broken=false
     Object.assign(shipState,{x:-141,z:-38.9,yaw:-Math.PI/2})
   }else if(shipState){
     Object.assign(shipState,{x:-151,z:-38.9,yaw:Math.PI/2})
     speed=target=0;gear=0
     if(!fuel||broken){shipState.x=-143;running=false}
   }
   labels()
 })
 const drain=btn('Вычерпать',()=>flood=max(0,flood-5))
 const shore=btn('На берег',()=>{
   if(!shipState||online||speed>.1||land(shipState.x,shipState.z)<-12)return
   const {x,z,yaw}=shipState
   let dx=1
   while(dx<20&&land(x+dx,z)<1.9&&land(x-dx,z)<1.9)dx+=.25
   const dir=land(x+dx,z)>=1.9?1:-1
   running=false;target=gear=speed=0;pull=-1
   box.hidden=true;pool.visible=cord.visible=false
   disembark({x,z,yaw,large},x+dir*dx,z,()=>{box.hidden=false;labels()})
 })
 const leave=btn('В меню',()=>online?network.back():title())
 const map=box.querySelector('canvas').getContext('2d')
 const base=document.createElement('canvas');base.width=170;base.height=164
 const g=base.getContext('2d')
 for(let x=0;x<170;x+=2)for(let y=0;y<164;y+=2){
    g.fillStyle=land(x*9-1440,y*9-1360)>0?'#687a48':'#1c5059'
    g.fillRect(x,y,2,2)
 }
 g.fillStyle='#ffce7b';g.fillRect(141,144,6,6)
 g.fillStyle='#fff4ce';g.font='12px system-ui';g.fillText('Причал',94,143)
 function chart(state){
   map.drawImage(base,0,0)
   map.save();map.translate((state.x+1440)/9,(state.z+1360)/9);map.rotate(-state.yaw)
   map.fillStyle='#fff';map.beginPath();map.moveTo(0,8);map.lineTo(-5,-5);map.lineTo(5,-5);map.fill();map.restore()
 }
 function labels(){
   power.textContent=['Малый ход','Полный газ','Сбросить газ'][gear]
   power.disabled=!running||tied
   motor.textContent=broken?'Срезало шпонку':running?'Заглушить':pull<0?'Взять шнур':pull>.32&&pull<.91?'Дёрнуть сейчас!':'Натянуть…'
   motor.disabled=tied||broken||fuel<=0
   stand.textContent=standing?'Сесть':'Встать'
   light.textContent=['Закат','Ночь','День'][daylight]
   cargo.textContent='В лодке · '+people+'/3'
   position.textContent=['Корма','Середина','Нос'][seat]+' ↻'
   swap.textContent=(large?'Малый':'Большой')+' Чих-Пых'
   view.textContent='Вид · '+['Мотор','С носа','Кильватер','Сбоку'][cam]
   skies.textContent=storm?'Ясно':'Ливень'
   box.querySelector('b').textContent=(!large?'Малый':'Большой')+' Чих-Пых'
 }
 canvas.addEventListener('pointerdown',e=>{
   if(box.hidden)return
   drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
   if(box.hidden||!drag)return
   angle+=(e.clientX-drag[0])*.009;elev=max(.04,min(1.36,elev+(e.clientY-drag[1])*.007))
   drag=[e.clientX,e.clientY]
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 function step(state,keys,dt){
   const steer=turn||Number(!!(keys.KeyA||keys.ArrowLeft))-Number(!!(keys.KeyD||keys.ArrowRight))
   shipState=state
   if(online){
     state.rudder=steer
     const world=network.world,self=world?.players.find(p=>p.id===state.player)
     if(self?.activity!=='ride')return
     const v=world.week.voyages[self.vessel]
     large=self.vessel===0;speed=v.speed
     team=world.players.filter(p=>p.online&&p.activity==='ride'&&p.vessel===self.vessel)
     people=team.length;gear=v.gear
     const k=Math.hypot(state.x-v.x,state.z-v.z)>10?1:min(1,dt*11)
     state.x+=(v.x-state.x)*k;state.z+=(v.z-state.z)*k
     state.yaw+=Math.atan2(sin(v.yaw-state.yaw),cos(v.yaw-state.yaw))*k
     labels();power.disabled=v.captain!==state.player
     box.querySelector('span').textContent='Рулевой · '+(crew[v.captain]?.name||'…')+' · '+people+'/3 · '+Math.round(speed*(large?43:29))+' км/ч'
     chart(state);return
   }
   if(pull>=0){pull=(pull+dt*.88)%1.36;labels()}
   starter=max(0,starter-dt)
   flood=min(30,flood+dt*(storm?.16+speed*.32:0)+(speed>.7&&steer?.035*dt:0))
   drain.hidden=flood<.5;drain.textContent='Вычерпать · '+Math.ceil(flood)+' л'
   shore.hidden=land(state.x,state.z)<-12||speed>.1
   shore.disabled=tied

   const mass=1-.072*(people-1)-flood*.0034
   speed+=(target-speed)*(1-Math.exp(-dt*(target?1.35:.54)*mass))
   if(speed>.14&&(standing||seat)){standing=false;seat=0;labels()}
   state.yaw+=steer*speed*dt*.74*mass
   const velocity=speed*(large?11.8:7.6)*mass
   const x=state.x+velocity*sin(state.yaw)*dt,z=state.z+velocity*cos(state.yaw)*dt
   const clearance=-land(x,z)
   const pier=x> -145&&Math.abs(z+41)<1.9
   const rock=Math.hypot(x+132,z+28)<3.6
   if(!tied&&velocity>.01&&(clearance<2.8||pier||rock||z< -1310||z>50||x< -1410)){
     pull=-1;if(velocity>5&&clearance<3.2)broken=true
     state.yaw+=Math.PI;target=speed=gear=0;running=false;labels()
   }else if(!tied){state.x=x;state.z=z}
   // Slow alongside the planks to leave time to secure the painter.
   if(!tied&&gear===1&&Math.hypot(state.x+141,state.z+39)<5.7){
     speed*=.22;target=gear=0;labels()
   }
   if(running)fuel=max(0,fuel-dt*(.048+.34*speed*speed)/mass)
   if(!fuel&&running){running=false;target=gear=0;labels()}
   distance=Math.hypot(state.x+141,state.z+39)
   warning=tied?'Привязались · Мотор проверен, бак полон':broken||!fuel?'Вызови буксир к причалу':clearance<9?'Мель · Сбрось газ':distance<6?'Можно привязать лодку':distance<22?'До настила '+Math.ceil(distance)+' м · Малый ход':'До причала '+Math.round(distance)+' м'
   moor.textContent=tied?'Отвязать':distance<6?'Привязать':broken||!fuel?'Вызвать буксир':'К причалу'
   moor.disabled=!tied&&distance<6&&speed>=.16
   position.disabled=stand.disabled=speed>=.15

   line.visible=tied;chart(state)
   state.hour=[15.5,20.7,24][daylight];state.rain=storm
   box.querySelector('span').textContent=Math.round(velocity*3.6)+' км/ч · '+Math.ceil(fuel)+'% · '+warning

 }
 function pose(camera,state,t){
   const ship=large?boat:tow
   boat.visible=large;tow.visible=!large
   ship.position.x=state.x;ship.position.z=state.z;ship.rotation.y=state.yaw
   for(const c of crew)c.m.visible=false
   const driver=crew[team[0]?.id??state.player].m
   if(online&&!team.length)return
   pool.visible=!online&&flood>.5
   if(pool.visible){
     pool.position.copy(ship.localToWorld(new Vector3(0,.116+flood*.004,.02+.12*sin(t*3))))
     pool.quaternion.copy(ship.quaternion);pool.rotateZ(-ship.rotation.z*.54);pool.rotateX(.014*sin(3*t))
   }
   cord.visible=!online&&(pull>=0||starter>0)
   if(cord.visible){
     const length=.28+(starter>0?starter*1.14:.16*pull)
     cord.position.copy(ship.localToWorld(new Vector3(.02,1.05,-2.16+length/2)))
     cord.quaternion.copy(ship.quaternion);cord.scale.z=length
   }
   ship.position.y-=.019*(people-1)
   ship.rotation.x+=.021*(seat-1)+.022*(people-1)
   ship.rotation.z+=(standing?.067:.017)*sin(t*2.3)+.036*(people===2?1:0)
   for(let i=0;i<people;i++){
     const slot=(seat+i)%3,person=crew[team[i]?.id??(state.player+i)%6].m
     person.visible=true
     person.position.copy(ship.localToWorld(new Vector3(slot===0?-.23:.14,i||!standing?.093:.165,[-1.4,0,1.32][slot])))
     person.quaternion.copy(ship.quaternion)
     if(i)person.rotateY(slot===2?2.45:-.64)
     animate(person,t+i,0,false,!!i||!standing)
   }
   const {head,spine,hands,elbows}=driver.userData
   head.rotation.y=.23*sin(t*.71)
   if(spine)spine.rotation.y=-.23
   hands[1].rotation.x=starter>0?-.3-starter*2.15:.44
   hands[1].rotation.y=ship.userData.rudder||0
   if(elbows)elbows[1].rotation.x=-.24
   const portrait=max(1,1.26/camera.aspect)
   const local=(x,y,z)=>ship.localToWorld(new Vector3(x,y,z))
   const orbit=(r,y,z)=>{
     const dist=r*portrait
     camera.position.copy(local(dist*sin(angle)*cos(elev),y+dist*sin(elev),z+dist*cos(angle)*cos(elev)))
     camera.lookAt(local(0,y,z))
   }
   if(cam===1)orbit(large?2.06:1.75,.78,-2.46)
   else if(cam===2){
     camera.position.copy(local(-.29,1.49,-.36))
     camera.lookAt(local(sin(angle)*5,.44+(elev-.35)*4,cos(angle)*5))
   }else if(cam===3){
     camera.position.copy(local(.43,1.59,-1.93))
     camera.lookAt(local(sin(angle)*5,.94+(elev-.35)*4,cos(angle)*5-1.93))
   }else orbit(6.15,.66,-.48)
 }
 return {open(shared=false){
   online=shared;team=[];flood=starter=0;pull=-1
   for(const b of [moor,position,stand,skies,light,cargo,motor,swap])b.hidden=online
   leave.textContent=online?'В комнату':'В меню'
   shore.hidden=drain.hidden=true;dock.visible=true;box.hidden=false;running=true;gear=2;seat=daylight=0;people=3;tied=broken=standing=false;fuel=100;speed=.5;target=1;angle=2.28;cam=0;large=true;elev=.355;storm=false;labels()},
   close(){pool.visible=cord.visible=dock.visible=false;box.hidden=true;drag=null;turn=0},step,pose,get speed(){return speed},get large(){return large}}
}
