const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.setViewportSize({width:390,height:844})
await p.waitForSelector('#groupFilter option',{state:'attached'})
await p.waitForFunction(()=>document.querySelector('#net').textContent)
if(!process.argv[2])await p.screenshot({path:'docs/Saku-mobile.png',fullPage:true})
if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow')
const picker=p.waitForEvent('filechooser')
await p.click('.actions button:nth-child(3)')
await picker
await p.setInputFiles('#photo',require('path').resolve(process.env.USERPROFILE,'Downloads/test masuk.jpeg'))
const assert=require('node:assert/strict')
for(const [key,v] of Object.entries({amount:'126.000',date:'2026-12-13',type:'Masuk',category:'QRIS masuk',method:'QRIS'}))assert.equal(await p.inputValue('[name='+key+']'),v)
assert.match(await p.inputValue('[name=name]'),/dari .+ ke FINDIG/)
await p.click('#entry button.primary')
await p.selectOption('#groupFilter',{label:'QRIS masuk'})
assert.match(await p.innerText('.row'),/\+Rp126.000/)
console.log('OK QRIS')
await b.close()})().catch(e=>{console.error(e);process.exit(1)})

