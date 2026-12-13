const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage()
 await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
 const expected=[
 ['Spesial Belut Surabaya H. Poer','Makan','','',''],
 ['Indomaret Kedamean','Minimarket','49.900','2026-11-29','Non Tunai'],
 ["McDonald's Gresik Kota Baru",'Makan','114.500','2026-09-17','Non Tunai'],
 ['Indomaret Kapten Dulasim','Minimarket','61.200','2026-12-06','Non Tunai']]
 for(const f of fs.readdirSync('../contoh struk').filter(f=>f.includes('11.02.3')&&f.endsWith('.jpeg')).sort()){
 await p.setInputFiles('#photo','../contoh struk/'+f)
 await p.waitForSelector('#entry')
 console.log(f,await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry')))))
 const fields=await p.evaluate(()=>['name','category','amount','date','method'].map(k=>document.querySelector('#entry').elements.namedItem(k).value))
 require('node:assert/strict').deepEqual(fields,expected.shift())
 await p.evaluate(()=>document.querySelector('dialog').close())
 }
 }finally{await b.close()}
})()





