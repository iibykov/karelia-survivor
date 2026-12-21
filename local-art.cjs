// Bundle optional portrait art into the offline HTML. Do not fetch assets
// at runtime, and never require trip photos to build the public edition.
const fs=require('node:fs')
const file='cast.local.json'
const pack=process.argv[2]!=='online.html'&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null
if(pack){
 for(const key of ['image','rear','shirts']){
   if(!pack[key]?.startsWith('data:image/png;base64,'))throw Error('Missing local artwork: '+key)
 }
 for(const key of ['points','outlines','ears','pitch','widthScale','crown']){
   if(pack[key]?.length!==6)throw Error('Expected six cast entries: '+key)
 }
}
module.exports={__VOICES__:pack&&fs.existsSync('voices.local.json')?fs.readFileSync('voices.local.json','utf8'):'null',__LOCAL_CAST__:JSON.stringify(pack),
 __COMPANY_GLB__:JSON.stringify(pack?fs.readFileSync('art/company.glb').toString('base64'):null),
 __TRAIL_GLB__:JSON.stringify(pack?fs.readFileSync('art/chikh.glb').toString('base64'):null)}
