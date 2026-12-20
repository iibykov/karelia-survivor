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
