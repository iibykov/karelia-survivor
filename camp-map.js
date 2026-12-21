// Plan of the current playable clearing. Only the two trail exits are
// projected to its edge. No changes to the terrain or building positions.
export function plan(state,points,bed){
 const pos=([x,z])=>[275+12*x,168+10*z]
 let svg='<svg class="localPlan" viewBox="0 0 550 282" xmlns="http://www.w3.org/2000/svg"><rect width="550" height="282" fill="#435f4b"/>'
 for(let i=0;i<5;i++){
   svg+='<ellipse cx="273" cy="170" rx="'+(178+25*i)+'" ry="'+(116+15*i)+'" fill="'+(i?'none':'#6d8257')+'" stroke="#b3c18b" opacity="'+(i?.26:.87)+'"/>'
 }
 for(let i=0;i<58;i++){
   const x=(i*187.54)%550,y=(i*92.31)%282
   if(Math.hypot((x-275)/205,(y-156)/130)<1)continue
   svg+='<path d="M-9 5 0-13 9 5 4 5 11 15-11 15-4 5Z" fill="'+(i%2?'#254d42':'#375847')+'" transform="translate('+x+' '+y+')"/>'
 }
 svg+='<path d="M0 113 Q78 139 150 146 T286 176 L455 131 550 71 M315 180 323 0" fill="none" stroke="#dac49c" opacity=".77" stroke-dasharray="7 6" stroke-width="3"/>'
 for(const [x,z,c] of [[-7,7.8,'#984b32'],[9,7,'#ba834e'],[0,7.5,'#334542']]){
   const [u,v]=pos([x,z])
   svg+='<rect x="'+(u-39)+'" y="'+(v-22)+'" width="78" height="44" rx="4" fill="'+c+'" stroke="#e9ce96" stroke-width="1.4"/>'
   svg+='<path d="M'+u+' '+(v-22)+'v44" stroke="#e9ce96"/>'
 }
 svg+='<g font-size="16" font-family="system-ui" text-anchor="middle" font-weight="650" fill="#fff5df" stroke="#173d35" stroke-width="4" paint-order="stroke">'
 for(const [key,name,offX,offY] of [['table','Стол',0,30],['bed',state.player===5||state.player===0?'Б':'А',0,35],['fire','Костёр',52,8],['range','Бочка',52,6],['car','Пикап',48,6],['mush','Лисички',0,27],['wood','Дрова',0,27],['pier','К лодкам',5,-20],['fruit','Черника',-7,-19]]){
   const [x,y]=key==='pier'?[48,124]:key==='fruit'?[493,101]:pos(key==='bed'?bed(state.player):points[key])
   svg+='<g data-place="'+key+'" style="cursor:pointer"><circle cx="'+x+'" cy="'+y+'" r="8" fill="'+(key===state.wild.mark?'#ffc14b':'#bdd191')+'"/><text x="'+(x+offX)+'" y="'+(y+offY)+'">'+name+'</text><circle cx="'+x+'" cy="'+y+'" r="19" fill="transparent" stroke="none"/></g>'
 }
 const [x,y]=pos([state.x,state.z])
 svg+='<path d="M0 -12 8 10 0 6-8 10Z" fill="white" transform="translate('+x+' '+y+') rotate('+(180-state.yaw*180/Math.PI)+')"/>'
 return svg+'</g></svg>'
}

// A correction layer in metres. Never mutates the navigable world.
export function survey(panel,points,read,write,back){
 const labels=['Корпус Б','Корпус А','Чёрный тент','Костёр','Пикап','Рогатка','Лисички','Дрова','Стол']
 const original=[[-7,7.8],[9,7],[0,7.5],points.fire,[3,-8],points.range,points.mush,points.wood,points.table]
 let draft=read('survey',original),index=0,drag=null
 const delta=(i)=>draft[i].map((n,j)=>+(n-original[i][j]).toFixed(1))
 const report=()=>labels.map((l,i)=>[i,l,...delta(i)]).filter(([,,x,z])=>x||z).map(([i,l,x,z])=>
  (i+1)+'. '+l+' — '+[x&&Math.abs(x)+' м '+(x>0?'вправо':'влево'),z&&Math.abs(z)+' м '+(z>0?'вниз':'вверх')].filter(Boolean).join(', ')).join('\n')
 panel('Поправки к местности · 1 клетка = 2 м','План лагеря',
 '<svg id="survey" style="width:100%;touch-action:none;border-radius:12px;background:#38564a" viewBox="-200 -160 400 300"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#90b89e" opacity=".34"/></pattern></defs><rect x="-200" y="-160" width="400" height="300" fill="url(#grid)"/><path d="M-200 -30L0 0 200 -34" stroke="#d4c195" stroke-dasharray="6 4" fill="none"/><text x="-193" y="-44" font-size="11" fill="white">← Лодки</text><text x="126" y="-47" font-size="11" fill="white">Черника →</text></svg><p id="where"></p><small>Перетащи номер. Поправки сохраняются на этом устройстве отдельно от игры.</small><textarea readonly id="deltas" style="width:100%;height:68px"></textarea>',
 [['Скачать поправки',()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report()],{type:'text/plain'}));a.download='Лагерь.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }],['Вернуть выбранное',()=>{draft[index]=original[index].slice();paint()}],['В меню',back]])
 const svg=document.querySelector('#survey')
 for(let i=0;i<labels.length;i++)svg.insertAdjacentHTML('beforeend','<g data-id="'+i+'" style="cursor:grab">'+(i<3?'<rect x="-30" y="-22" width="60" height="44" rx="4" fill="'+['#a95542','#aa7851','#253134'][i]+'"/>':'')+'<circle r="10"/><text text-anchor="middle" y="4" font-size="12" font-weight="bold">'+(i+1)+'</text></g>')
 draft=draft.map(p=>p.slice())
 function paint(){
  svg.querySelectorAll('g').forEach((el,i)=>{
   el.setAttribute('transform','translate('+draft[i].map(v=>v*10).join(' ')+')')
   el.querySelector('circle').setAttribute('fill',i===index?'#ffb354':'#f3ead2')
  })
  document.querySelector('#where').textContent=(index+1)+' · '+labels[index]+'　'+draft[index].join(' / ')+' м'
  const out=document.querySelector('#deltas');out.value=report();out.placeholder='Здесь появятся сдвиги относительно схемы'
  write('survey',draft)
 }
 const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 svg.onpointerdown=e=>{
  const g=e.target.closest('g');if(!g)return
  index=+g.dataset.id;svg.setPointerCapture(e.pointerId)
  const p=local(e);drag=[p.x-10*draft[index][0],p.y-10*draft[index][1]];paint()
 }
 svg.onpointermove=e=>{
  if(!drag)return
  const p=local(e)
  draft[index]=[Math.min(190,Math.max(-190,Math.round(p.x-drag[0])))/10,Math.min(130,Math.max(-150,Math.round(p.y-drag[1])))/10];paint()
 }
 svg.onlostpointercapture=()=>drag=null
 paint()
}
