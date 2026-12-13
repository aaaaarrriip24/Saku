const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.setInputFiles('#photo',require('path').resolve(process.env.USERPROFILE,'Downloads/WhatsApp Image 2026-11-14 at 13.59.56.jpeg'))
const assert=require('node:assert/strict')
await p.waitForSelector('#entry')
const result=await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry'))))
console.log(result,await p.textContent('#entry p'))
assert.deepEqual(result,{items:'',type:'Keluar',amount:'28.000',date:'2026-11-14',method:'Tunai',category:'Minimarket',name:'FamilyMart Panglima Sudirman Gresik'})
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
