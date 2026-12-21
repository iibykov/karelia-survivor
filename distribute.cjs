const fs=require('node:fs'),path=require('node:path')
const folder=process.argv[2]
fs.mkdirSync(folder,{recursive:true})
const copy=(from,to=from)=>fs.copyFileSync(from,path.join(folder,to))
for(const file of ['online.html','server.cjs','rooms.cjs','shared.cjs','shores.cjs','lan.cjs','launch.command','start.cmd'])copy(file)
fs.cpSync('node_modules/ws',path.join(folder,'node_modules/ws'),{recursive:true})
fs.chmodSync(path.join(folder,'launch.command'),0o755)
copy('NETWORK.md')
