const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.setInputFiles('#photo',require('path').resolve(process.env.USERPROFILE,'Downloads/WhatsApp Image 2026-12-13 at 11.42.30.jpeg'))
const assert=require('node:assert/strict')
await p.waitForSelector('#entry')
const result=await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry'))))
console.log(result,await p.textContent('#entry p'))
assert.equal(result.method,'Tunai')
assert.equal(result.amount,'118.000')
assert.equal(result.date,'2026-11-15')
assert.equal(await p.evaluate(()=>receiptAmount('NON TUNAL 118.000').cash),undefined)
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
