const {createGame}=require('./server.cjs')
const {networkInterfaces}=require('node:os')
const {execFile}=require('node:child_process')
const preferred=Object.entries(networkInterfaces()).flatMap(([name,addrs])=>
 addrs.filter(a=>a.family==='IPv4'&&!a.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))
 .map(a=>({host:a.address,weight:/^(en\d+|wlan|eth|Wi-Fi|Ethernet)/i.test(name)?0:1})))
 .sort((a,b)=>a.weight-b.weight)
const host=preferred[0]?.host||'127.0.0.1'
const app=createGame()
let fallback=false
app.on('error',e=>{
 if(e.code==='EADDRINUSE'&&!fallback){
   fallback=true
   console.log('Порт 8787 занят. Для переноса недели на новый адрес загрузи файл сохранения.')
   app.listen(0,host)
   return
 }
 console.error(e.message);process.exitCode=1
})
app.on('listening',()=>{
 const address='http://'+host+':'+app.address().port+'/'
 console.log('\nШалозеро  /  Своя компания\n')
 console.log(address)
 console.log(host==='127.0.0.1'?'Нет адреса локальной сети. Сейчас доступ с этого компьютера.':'Друзьям нужна та же локальная сеть.')
 console.log('Выбери «Играть по сети», героя и «Создать комнату». Скопируй приглашение.\nОставь окно открытым на время игры. Для остановки нажми Ctrl+C.')
 if(process.argv.includes('--open')&&!process.env.NO_BROWSER){
   const windows=process.platform==='win32'
   execFile(windows?'rundll32':process.platform==='darwin'?'open':'xdg-open',windows?['url.dll,FileProtocolHandler',address]:[address],e=>{if(e)console.log('Открой адрес в браузере.')})
 }
})
app.listen(8787,host)
