const stores=['transactions','receipts']
function splitRecord(item,proofs){
 const {photo,raw,...record}=item
 record.hasReceipt=!!(photo||raw)
 if(record.hasReceipt)proofs.put({id:item.id,photo,raw:raw||''})
 return record
}
function openLedger(){
 const request=indexedDB.open('saku',2)
 request.onblocked=()=>alert('Tutup tab Saku lain agar pembaruan database bisa dilanjutkan. Jangan hapus data situs.')
 request.onerror=()=>alert('Database gagal dibuka. Jangan hapus data situs. Periksa ruang penyimpanan dan muat ulang.')
 request.onupgradeneeded=e=>{
 const database=request.result
 const tx=request.transaction
 const table=e.oldVersion===1?tx.objectStore('personal'):database.createObjectStore('transactions',{keyPath:'id'})
 if(e.oldVersion===1)table.name='transactions'
 const proofs=database.createObjectStore('receipts',{keyPath:'id'})
 table.createIndex('date','date')
 table.createIndex('categoryDate',['category','date'])
 table.createIndex('typeDate',['type','date'])
 table.createIndex('duplicate',['date','type','amount'])
 if(e.oldVersion===1){
 const cursor=table.openCursor()
 cursor.onsuccess=()=>{
 const row=cursor.result
 if(!row)return
 row.update(splitRecord(classifyExisting(row.value),proofs))
 row.continue()
 }
 }else if(typeof seed==='function'&&database.name==='saku-demo-v01'){
 seed().forEach(t=>table.add(t))
 }
 }
 request.onsuccess=()=>{
 db=request.result
 db.onversionchange=()=>{db.close();alert('Database diperbarui. Muat ulang Saku.')}
 refresh()
 }
}
function writeLedger(items,remove,updating){
 const tx=db.transaction(stores,'readwrite')
 const table=tx.objectStore('transactions'),proofs=tx.objectStore('receipts')
 try{
 for(const item of items){
 if(remove){table.delete(item.id);proofs.delete(item.id);continue}
 const record=splitRecord(item,proofs)
 record.updatedAt=new Date().toISOString()
 if(updating)table.put(record)
 else{
 record.createdAt=record.updatedAt
 table.add(record)
 }
 }
 }catch(error){tx.abort();throw error}
 return tx
}
function openTransaction(item){
 if(!item.hasReceipt)return edit(item)
 const req=db.transaction('receipts').objectStore('receipts').get(item.id)
 req.onerror=()=>alert('Bukti gagal dimuat. Coba lagi.')
 req.onsuccess=()=>{
 if(!req.result)return alert('Bukti tidak ditemukan. Transaksi tetap tersimpan.')
 edit({...item,...req.result})
 }
}
