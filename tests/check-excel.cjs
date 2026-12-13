const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(5000);p.on('pageerror',console.log)
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
await p.waitForSelector('.row')
await p.click('nav button')
const download=p.waitForEvent('download')
await p.click('#downloadExcel')
await (await download).saveAs('examples/Saku-Contoh.xlsx')
await p.goto('http://192.168.1.6:4173/')
await p.waitForSelector('.empty')
const bytes=await p.evaluate(()=>Array.from(makeReport(Array.from({length:12},(_,i)=>({category:'B & <A> '+i,name:'=1+2',date:'2026-12-03',amount:10000+i,type:'Keluar',method:'Non Tunai'})),'Uji')))
fs.writeFileSync(require('path').join(require('os').tmpdir(),'saku-check.xlsx'),Buffer.from(bytes))
}finally{await b.close()}
})()

