const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.setInputFiles('#photo',require('path').resolve(process.env.USERPROFILE,'Downloads/WhatsApp Image 2026-12-13 at 11.10.43.jpeg'))
const assert=require('node:assert/strict')
await p.waitForSelector('#entry')
const result=await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry'))))
console.log(result)
assert.deepEqual(result,{items:'',type:'Keluar',amount:'24.000',name:'Tong Tji Tea House Icon Gresik',date:'2026-12-05',method:'QRIS',category:'Kafe'})
assert.deepEqual(await p.evaluate(()=>['QRIS','ORIS','QR1S'].map(q=>storeQR('Grand Total 24.000\n'+q+' BCA : 24.000'))),Array(3).fill('QRIS'))
await p.click('#entry button.primary')
await p.locator('.row').filter({hasText:'Tong Tji'}).first().click()
assert.equal(await p.inputValue('[name=method]'),'QRIS')
await b.close()})().catch(e=>{console.error(e);process.exit(1)})

