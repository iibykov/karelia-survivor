const fs=require('fs')
const code=require('esbuild').buildSync({loader:{'.png':'dataurl'},define:require('./local-art.cjs'),entryPoints:['game.js'],bundle:true,format:'iife',write:false,minify:true,legalComments:'inline'}).outputFiles[0].text
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
fs.writeFileSync(process.argv[2]||'karelia.html',fs.readFileSync('index.html','utf8').replace('/*BUNDLE*/',()=>('/*! '+license+' */\n'+code.replace(/<\/script/gi,'<\\/script'))))
