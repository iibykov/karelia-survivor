import {Vector3} from 'three'
const {sin,cos,min,max}=Math
export function boatTrip({scene,crew,boat,tow,title,animate,canvas}){
 let speed=0,target=1,angle=2.28,elev=.355,cam=0,large=true,drag=null,storm=false
 const box=document.createElement('div')
 box.id='helmsman';box.hidden=true
 box.innerHTML='<header><small>Шалозеро　 /　 Пробный выход</small><b></b><span></span></header><nav></nav>'
 document.body.append(box)
 const btn=(name,action)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>action(b)
   box.querySelector('nav').append(b)
   return b
 }
 let turn=0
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
 const power=btn('Сбросить газ',()=>{target=target?0:1;labels()})
 const swap=btn('Малый Чих-Пых',()=>{large=!large;labels()})
 const view=btn('Вид · Мотор',()=>{cam=(cam+1)%4;angle=[2.28,3.8,0,Math.PI][cam];labels()})
 const skies=btn('Ливень',()=>{storm=!storm;labels()})
 btn('В меню',title)
 function labels(){
   power.textContent=target?'Сбросить газ':'Полный газ'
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
   speed+=(target-speed)*(1-Math.exp(-dt*(target?1.35:.54)))
   state.yaw+=steer*speed*dt*.69
   const velocity=speed*(large?11.8:7.6)
   const x=state.x+velocity*sin(state.yaw)*dt,z=state.z+velocity*cos(state.yaw)*dt
   if(Math.hypot(x+668,z+701)>224){
     state.yaw=Math.atan2(-668-x,-701-z)
   }else{state.x=x;state.z=z}
   state.rain=storm
   box.querySelector('span').textContent=Math.round(velocity*3.6)+' км/ч　·　Тяни для обзора'+(touch?'':'　·　← → руль')
 }
 function pose(camera,state,t){
   const ship=large?boat:tow
   boat.visible=large;tow.visible=!large
   ship.position.x=state.x;ship.position.z=state.z;ship.rotation.y=state.yaw
   for(const c of crew)c.m.visible=false
   const driver=crew[state.player].m
   driver.visible=true
   driver.position.copy(ship.localToWorld(new Vector3(-.23,.093,-1.37)))
   driver.quaternion.copy(ship.quaternion)
   animate(driver,t,0,false,true)
   const {head,spine,hands,elbows}=driver.userData
   head.rotation.y=.23*sin(t*.71)
   if(spine)spine.rotation.y=-.23
   hands[1].rotation.x=.44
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
 return {open(){box.hidden=false;speed=.5;target=1;angle=2.28;cam=0;large=true;elev=.355;storm=false;labels()},
   close(){box.hidden=true;drag=null;turn=0},step,pose,get speed(){return speed},get large(){return large}}
}
