const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.setInputFiles('#photo',require('path').resolve(process.env.USERPROFILE,'Downloads/WhatsApp Image 2026-12-13 at 11.08.27.jpeg'))
const assert=require('node:assert/strict')
await p.waitForSelector('#entry')
const result=await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry'))))
console.log(result)
assert.deepEqual(result,{items:'',type:'Keluar',amount:'402.600',name:'Sociolla Icon Mall Gresik',date:'2026-12-05',method:'Non Tunai',category:'Kecantikan'})
assert.equal(await p.evaluate(()=>merchant('BANK BNI\nTOKO MAJU\nJL. MAWAR\nMID: 1234\nCARD TYPE: DEBIT').name),'TOKO MAJU')
await b.close()})().catch(e=>{console.error(e);process.exit(1)})

