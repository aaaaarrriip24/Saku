const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const sql=new(require('node:sqlite').DatabaseSync)(':memory:')
sql.exec(require('fs').readFileSync(__dirname+'/../database/schema.sql','utf8'))
sql.exec("INSERT INTO workspaces VALUES('a','Personal'); INSERT INTO transactions(workspace_id,id,date,type,amount,name,category,method) VALUES('a','1','2026-11-15','Keluar',118000,'Sky','Makan','Tunai')")
assert.throws(()=>sql.exec("INSERT INTO receipts(workspace_id,transaction_id) VALUES('b','1')"))
sql.close()
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage()
 p.setDefaultTimeout(6000)
 p.on('pageerror',console.error)
 const url='http://127.0.0.1:4173/'
 await p.goto(url+'style.css')
 await p.evaluate(()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('saku',1)
 req.onupgradeneeded=()=>{
 const table=req.result.createObjectStore('personal',{keyPath:'id'})
 const t={id:'one',type:'Keluar',date:'2026-11-15',amount:118000,name:'Test',category:'Makan',method:'Tunai',classified:true}
 table.add(t)
 table.add({...t,id:'two',name:'Bukti',amount:49900,method:'Bank',photo:new Blob(['proof']),raw:'OCR test'})
 }
 req.onsuccess=()=>{req.result.close();resolve()}
 req.onerror=()=>reject(req.error)
 }))
 await p.goto(url)
 await p.waitForFunction(()=>rows.length===2)
 await p.click('#scopeAll')
 assert.equal(await p.locator('.row').count(),2)
 assert.equal(await p.evaluate(()=>rows.some(t=>t.photo||t.raw)),false)
 const proof=p.locator('.row').filter({hasText:'Bukti'})
 await proof.click();await p.waitForSelector('#preview',{state:'attached'})
 assert.equal(await p.inputValue('[name=method]'),'Non Tunai')
 assert.match(await p.textContent('#entry details'),/OCR test/)
 await p.fill('[name=amount]','51000')
 await p.click('#entry .primary')
 await p.waitForFunction(()=>rows.some(t=>t.amount===51000))
 await p.reload();await proof.waitFor()
 await proof.click();await p.waitForSelector('#preview',{state:'attached'})
 assert.equal(await p.evaluate(async()=>await(await fetch(document.querySelector('#preview').src)).text()),'proof')
 p.once('dialog',d=>d.accept())
 await p.click('#del')
 await p.waitForFunction(()=>rows.length===1)
 assert.equal(await p.evaluate(()=>new Promise(resolve=>{const r=db.transaction('receipts').objectStore('receipts').count();r.onsuccess=()=>resolve(r.result)})),0)
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href)
 await p.waitForFunction(()=>rows.length===8)
 console.log('Migration, attachment, edit, reload, delete and demo OK')
 }finally{await b.close()}
})()


