// Store small render copies separately from game saves. Keep a session copy
// when the browser disallows IndexedDB for file: pages or private windows.
export function album({canvas,panel,context}){
 const shots=new Map()
 let pending,db,loaded=false,open=null
 const request=async()=>{
   try{
     db=await new Promise((ok,no)=>{
       const q=indexedDB.open('shal-lake-photos',1)
       q.onupgradeneeded=()=>q.result.createObjectStore('pictures',{keyPath:'key'})
       q.onsuccess=()=>ok(q.result);q.onerror=no
     })
     const rows=await new Promise((ok,no)=>{
       const q=db.transaction('pictures').objectStore('pictures').getAll()
       q.onsuccess=()=>ok(q.result);q.onerror=no
     })
     for(const r of rows)if(!shots.has(r.key))shots.set(r.key,r)
     for(const r of shots.values())if(r.fresh)persist(r)
   }catch{db=null}
   loaded=true;open?.()
 }
 request()
 function persist(r){
   if(!db)return
   try{
     const store=db.transaction('pictures','readwrite').objectStore('pictures')
     store.put({...r,fresh:false})
     store.transaction.onabort=()=>db=null
     const rows=[...shots.values()].sort((a,b)=>a.at-b.at)
     for(const old of rows.slice(0,-120)){shots.delete(old.key);store.delete(old.key)}
   }catch{db=null}
 }
 function queue(id,label,delay=.32){
   const {trip,day,name}=context()
   if(!trip)return
   const key=trip+'/'+day+'/'+id
   if(shots.has(key)||pending?.key===key)return
   pending={key,trip,day,label,name,delay}
 }
 function capture(dt){
   if(!pending||(pending.delay-=dt)>0)return
   const r=pending;pending=null
   if(context().trip!==r.trip||shots.has(r.key))return
   const copy=document.createElement('canvas'),g=copy.getContext('2d')
   const scale=Math.min(1,1024/Math.max(canvas.width,canvas.height))
   copy.width=canvas.width*scale;copy.height=canvas.height*scale
   g.drawImage(canvas,0,0,copy.width,copy.height)
   r.url=copy.toDataURL('image/jpeg',.84);r.at=Date.now();r.fresh=true
   shots.set(r.key,r);persist(r)
 }
 function show(back,trip){
   function draw(){
     const rows=[...shots.values()].filter(r=>!trip||trip===r.trip).sort((a,b)=>b.at-a.at)
     const opts=[['Назад',()=>{open=null;back()}]]
     if(trip)opts.push(['Все поездки',()=>show(back)])
     panel('Карелия   /   '+rows.length+' из 120','Альбом поездок','<div class="roll"></div><small>'+(!loaded?'Открываем альбом…':!db?'Снимки доступны только до закрытия страницы.':rows.length?'Снимки хранятся в этом браузере. Открой кадр, чтобы скачать его.':'Первый кадр появится в лагере или на озере.')+'</small>',opts,'scrapbook')
     function detail(i){
       const r=rows[i]
       const opts=[['Скачать JPEG',()=>{
         const a=document.createElement('a');a.href=r.url;a.download='Karelia-'+r.at+'.jpg';a.click()
       }]]
       if(i)opts.push(['←',()=>detail(i-1)])
       if(i+1<rows.length)opts.push(['→',()=>detail(i+1)])
       opts.push(['Все кадры',draw])
       panel('Снимок '+(i+1)+' / '+rows.length,'','<img class="print">',opts,'scrapbook')
       document.querySelector('.print').src=r.url
       document.querySelector('#panel h2').textContent=r.label
     }
     rows.forEach((r,i)=>{
       const b=document.createElement('button'),img=new Image(),label=document.createElement('strong')
       img.loading=i<8?'eager':'lazy';img.src=r.url;img.alt=r.label
       label.textContent='ДЕНЬ '+r.day+'  /  '+r.name
       b.append(img,label,r.label);b.onclick=()=>detail(i)
       document.querySelector('.roll').append(b)
     })
   }
   open=()=>{if(document.querySelector('.roll'))draw()}
   draw()
 }
 return {show,queue,capture}
}
