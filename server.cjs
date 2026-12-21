// One Node process owns the rooms. Only the explicit multiplayer build is served.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {WebSocketServer}=require('ws')
const {createRooms}=require('./rooms.cjs')
function createGame(html=fs.readFileSync(path.join(__dirname,'online.html'))){
 const rooms=createRooms()
 const server=http.createServer((req,res)=>{
   const route=req.url.split('?')[0]
   if(route==='/favicon.ico'){res.writeHead(204);return res.end()}
   if(route==='/health')return res.end('ok')
   if(route!=='/'&&route!=='/index.html'){res.writeHead(404);return res.end()}
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
   res.end(html)
 })
 const sockets=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false})
 server.on('upgrade',(req,socket,head)=>{
   if(req.url!=='/play'||sockets.clients.size>=120)return socket.destroy()
   const origin=req.headers.origin
   if(origin&&origin!=='null'&&![ 'http://','https://' ].some(p=>origin===p+req.headers.host))return socket.destroy()
   sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,req))
 })
 sockets.on('connection',s=>{
   s.alive=true
   s.on('pong',()=>s.alive=true)
   s.on('error',()=>s.terminate())
   rooms.attach(s)
 })
 const ping=setInterval(()=>{for(const s of sockets.clients){if(!s.alive)s.terminate();else{s.alive=false;s.ping()}}},20000)
 server.on('close',()=>{rooms.close();clearInterval(ping);sockets.close()})
 return server
}
module.exports={createGame}
if(require.main===module){
 const port=Number(process.env.PORT||8787),lan=process.argv.includes('--lan')
 createGame().listen(port,lan||process.env.PORT?'0.0.0.0':'127.0.0.1',()=>{
   console.log('http://localhost:'+port)
   if(lan)for(const addresses of Object.values(require('node:os').networkInterfaces()))for(const ip of addresses)if(ip.family==='IPv4'&&!ip.internal)console.log('http://'+ip.address+':'+port)
 })
}
