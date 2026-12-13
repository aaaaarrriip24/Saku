let scanJob
function scanProgress({status,progress}){
 if(!scanJob)return
 const reading=status==='recognizing text'
 $('statusText').textContent=reading?'Membaca teks · '+Math.round(progress*100)+'%':'Menyiapkan pemindai…'
 if(reading)$('scanBar').value=progress
 else $('scanBar').removeAttribute('value')
}
function engine(){
 if(!worker){
 const pending=(async()=>{
 return await Tesseract.createWorker('eng',1,{logger:scanProgress,workerPath:location.origin+'/node_modules/tesseract.js/dist/worker.min.js',corePath:location.origin+'/node_modules/tesseract.js-core',langPath:location.origin+'/node_modules/@tesseract.js-data/eng/4.0.0_best_int'})
 })()
 worker=pending
 pending.catch(()=>{if(worker===pending)worker=null})
 }
 return worker
}
$('photo').addEventListener('click',()=>setTimeout(()=>engine(),0))
async function scanCopy(file){
 if(!window.createImageBitmap)return file
 const bitmap=await createImageBitmap(file)
 try{
 const {width,height}=bitmap
 const scale=Math.min(1,2600/Math.max(width,height),Math.sqrt(1600000/(width*height)))
 if(scale===1)return file
 const canvas=document.createElement('canvas')
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 return await new Promise(resolve=>canvas.toBlob(blob=>resolve(blob||file),'image/jpeg',.94))
 }finally{bitmap.close()}
}
function busy(active){
 $('photo').disabled=active
 $('quick').disabled=active
 document.querySelectorAll('.actions button,.row').forEach(b=>b.disabled=active)
 $('scanStatus').hidden=!active
 if(!active){$('statusText').textContent='';$('scanBar').removeAttribute('value')}
}
function stopScan(){
 if(!scanJob)return
 scanJob.abort()
}
$('photo').onchange=async e=>{
 const incoming=e.target.dataset.direction==='in'
 e.target.dataset.direction=''
 const photo=e.target.files[0];e.target.value='';if(!photo)return
 if(scanJob)return
 const job=scanJob=new AbortController()
 busy(true)
 $('statusText').textContent='Menyiapkan foto…'
 const timeout=setTimeout(()=>job.abort('timeout'),60000)
 let raw='',failure='',alternateDate=''
 try{
 const read=async()=>{
 const [ocr,input]=await Promise.all([engine(),scanCopy(photo)])
 if(job.signal.aborted)return ''
 scanProgress({status:'recognizing text',progress:0})
 const first=(await ocr.recognize(input)).data.text
 if(job.signal.aborted||incoming)return first
 alternateDate=await readSmallDate(ocr,input,first).catch(()=>'')
 if(job.signal.aborted)return first
 return refineReceipt(ocr,input,first).catch(()=>first)
 }
 raw=await Promise.race([read(),new Promise((_,reject)=>job.signal.onabort=()=>reject(job.signal.reason))])
 }catch(err){
 worker?.then(w=>w.terminate()).catch(()=>{})
 worker=null
 if(job.signal.aborted&&job.signal.reason!=='timeout')return
 failure=err==='timeout'?'Pemindaian melewati 60 detik. Isi manual atau coba potong foto.':'Foto belum bisa dibaca. Isi manual atau coba JPG atau PNG.'
 }finally{
 clearTimeout(timeout);scanJob=null;busy(false)
 }
 const card=cardSlip(raw)
 const transfer=card?null:transferDetails(raw,incoming)
 const primary=raw.split('\n--- Foto utuh ---\n')[0]
 const {value,note,cash}=transfer||receiptAmount(primary),date=parseDate(primary)||parseDate(raw)
 const info=transfer?{type:transfer.type,...transfer.describe(transfer.type)}:merchant(raw)
 const qr=storeQR(raw)
 const method=qr||transfer?.qris?'QRIS':card||transfer?'Non Tunai':cash?'Tunai':
 /\b(debit|kredit|transfer|gopay|ovo|shopeepay)\b|cashless|non[\s-]*tuna[itl1]/i.test(raw)?'Non Tunai':/\b(tuna[itl1]|cash)\b/i.test(raw)?'Tunai':''
 let learned=false
 if(!transfer&&info.name&&/[a-z]{4}/i.test(info.name)){
 const key=info.name.toLowerCase()
 const previous=rows.filter(t=>t.hasReceipt&&t.type==='Keluar'&&t.name.toLowerCase()===key)
 const categories=new Set(previous.map(t=>t.category))
 if(categories.size===1&&!categories.has('Lainnya')&&!categories.has(info.category)){
 info.category=previous[0].category;learned=true
 }
 }
 const uncertain=card&&/\b(?:declined|void|refund|reversal|failed|ditolak|dibatalkan)\b/i.test(raw)
 if(card)info.type=uncertain?'':incoming?'Masuk':'Keluar'
 const conflict=alternateDate&&alternateDate!==date
 edit({photo,...info,method,...(value&&!uncertain?{amount:value}:{}),date:alternateDate||date},raw)
 if(transfer){
 const fields=$('entry').elements
 let defaults=info
 fields.type.onchange=()=>{
 const next=transfer.describe(fields.type.value)
 for(const key of ['name','category'])if(fields.namedItem(key).value===defaults[key])fields.namedItem(key).value=next[key]
 defaults=next
 }
 if(!date)fields.date.value=''
 }
 const message=uncertain?'Status EDC perlu dicek. Periksa mutasi sebelum mencatat.':
 (card?(/\bdebit\b/i.test(raw)?'EDC debit. ':'EDC kartu. '):qr?qr+'. ':method?'':'Pilih metode pembayaran. ')+note
 $('entry').querySelector('p').textContent=failure||message+(learned?' Grup mengikuti riwayat toko ini.':'')+(conflict?' Dua pembacaan tanggal berbeda. Cocokkan tanggal dengan foto.':date?' Periksa tanggal dan keterangan.':' Tanggal belum terbaca. Isi tanggal transaksi.')
}
