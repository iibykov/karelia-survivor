// Three fillets, two sides each. Heat carries over when the pan is lifted.
export function fry({panel,easy,wet,finish,cancel}){
 const fish=[0,1,2].map(i=>({side:0,heat:[0,0],rate:[.87,1.08,.96][i],served:false}))
 let heat=.42,on=true,last=performance.now(),done=false
 panel('У огня  /  Большой Чих Пых','Корочка с двух сторон',
  '<small>Нажми на каждый кусок, когда низ подрумянится. Попади в золотую полосу дважды. Приподними сковородку, если жар слишком сильный.</small><div id="frying">'+
  fish.map((_,i)=>'<button data-fillet="'+i+'"><i></i><b></b><span></span></button>').join('')+'</div><p id="panHeat"></p>',
  [['Приподнять сковородку',()=>{on=!on}],['Дожарить автоматически',()=>end(0)],['Назад',cancel]],'wild')
 const el=document.querySelector('#frying'),buttons=[...el.querySelectorAll('button')]
 function end(n){
   if(done||!el.isConnected)return
   done=true;finish(n)
 }
 const top=easy?1.38:1.04
 function turn(i){
   const f=fish[i]
   if(f.served||f.heat[f.side]<.5)return
   if(!f.side){f.side=1;return}
   f.served=true;buttons[i].disabled=true
   if(fish.every(f=>f.served))end(fish.filter(f=>f.heat.every(h=>h>=.72&&h<=top)).length)
 }
 buttons.forEach((b,i)=>b.onclick=()=>turn(i))
 function frame(t){
   if(done||!el.isConnected)return
   const dt=Math.max(0,Math.min(.08,(t-last)/1000));last=t
   heat+=((on?wet?.85:1.12:.062)-heat)*dt*.86
   document.querySelector('#panHeat').textContent='Жар '+Math.round(heat*100)+'% · '+(wet?'Под дождём дольше':'Масло шипит')
   document.querySelector('.actions button').textContent=on?'Приподнять сковородку':'Вернуть на огонь'
   for(const [i,f] of fish.entries()){
     const b=buttons[i]
     if(!f.served)f.heat[f.side]+=dt*f.rate*heat*(easy?.099:.144)
     const n=f.heat[f.side]
     b.style.setProperty('--brown',Math.min(n,1.5))
     b.style.setProperty('--level',Math.min(100,n*64)+'%')
     b.style.setProperty('--target',top*64+'%')
     b.querySelector('span').textContent=f.served?'На тарелке':n>top?'Снимай!':n<.5?'Сторона '+(f.side+1):f.side?'На тарелку':'Перевернуть'
   }
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
