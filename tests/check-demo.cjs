const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'msedge'}),p=await b.newPage()
p.setDefaultTimeout(14000)
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>console.log(m.text().slice(0,200)));p.on('response',r=>{if(!r.ok())console.log(r.url())})
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.waitForSelector('.row:nth-child(8)');await p.setViewportSize({width:1280,height:960});await p.screenshot({path:'docs/Saku-preview.png',fullPage:true});await p.context().setOffline(true)
await p.setInputFiles('#csv','examples/contoh.csv')
await p.click('#review');await p.click('#commit');await p.waitForSelector('.row')
console.log(await p.innerText('#net'))
await p.click('.actions button');await p.fill('[name=amount]','5000');await p.fill('[name=name]','Cash');await p.click('form button')
await p.waitForSelector('.row:nth-child(3)')
await p.waitForTimeout(300);await p.reload();await p.waitForSelector('.row:nth-child(3)');console.log(await p.innerText('#net'))
const data=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=300;let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,800,300);ctx.font='46px Arial';ctx.fillStyle='black';ctx.fillText('TOKO BALI',50,70);ctx.fillText('12/12/2026',50,140);ctx.fillText('TOTAL Rp 75.000',50,220);return c.toDataURL()})
await p.setInputFiles('#photo',{name:'test.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')})
console.log(await p.inputValue('[name=amount]'),await p.innerText('details'));await b.close()
})().catch(e=>{console.log(e.message);process.exit(1)})

