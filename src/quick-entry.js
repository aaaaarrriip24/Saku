// Local parsing for a single transaction. Leave ambiguous fields editable.
function parseNote(input,now=new Date()){
 const text=input.trim().replace(/\s+/g,' ')
 const explicit=parseDate(text)
 const relative=new Date(now)
 if(/\bkemarin\b/i.test(text))relative.setDate(relative.getDate()-1)
 const uncertainDate=/\d[./-]\d{1,2}[./-]\d|\b(senin|selasa|rabu|kamis|jumat|sabtu|minggu|lalu|besok)\b/i.test(text)
 const date=explicit||(uncertainDate?'':relative.toLocaleDateString('sv-SE'))
 const clean=text.replace(/\b\d{1,4}[./-]\d{1,2}[./-]\d{2,4}\b/g,' ')
  .replace(/\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\s+\d{4}\b/gi,' ')
 const prices=[]
 const re=/(?:\brp\.?\s*)?\b\d+(?:[.,]\d+)*\s*(?:juta|j[t]|ribu|rb|k)?\b/gi
 for(const match of clean.matchAll(re)){
  const token=match[0].trim().toLowerCase()
  const suffix=token.match(/(juta|jt|ribu|rb|k)$/)?.[0]
  const num=token.replace(/^rp\.?\s*/,'').replace(/\s*(juta|jt|ribu|rb|k)$/,'')
  if(!suffix&&!token.startsWith('rp')&&(!/^\d{4,}$|^\d{1,3}(?:[.,]\d{3})+$/.test(num)))continue
  const value=suffix?Number(num.replace(',','.'))*(suffix.startsWith('j')?1e6:1000):amount(num)
  if(!Number.isSafeInteger(value)||value<=0||value>999999999999999)continue
  const before=clean.slice(0,match.index)
  prices.push({value,total:/\b(?:total|totalnya|semuanya|jadi)\s*[:=]?\s*$/i.test(before),index:match.index,end:match.index+match[0].length})
 }
 const totals=prices.filter(p=>p.total)
 const complex=/\b(?:diskon|kembali|kembalian|potongan|ongkir|pajak|masing|per|satuan)\b|\d\s*[x×]\s*\d/i.test(clean)
 const value=totals.length===1?totals[0].value:complex||totals.length?0:prices.reduce((n,p)=>n+p.value,0)
 const method=/\bqris\b/i.test(text)?'QRIS':/\b(non[\s-]*tunai|transfer|debit|kredit|bank|gopay|ovo|dana|shopeepay|cashless)\b/i.test(text)?'Non Tunai':/\b(tunai|cash|kontan)\b/i.test(text)?'Tunai':''
 const incoming=/\b(terima|diterima|dapat|masuk|pemasukan|gaji|pendapatan|dibayar|bonus|penjualan)\b/i.test(text)
 const outgoing=/\b(beli|bayar|belanja|keluar|pengeluaran|bensin|makan|kopi|ongkos|pesan)\b/i.test(text)
 const type=incoming&&outgoing?'':incoming?'Masuk':outgoing?'Keluar':''
 const place=clean.match(/\b(?:di|dari|ke)\s+(.+?)(?=\s+(?:pakai|lewat|via|dengan|sebesar|seharga|total|rp|tunai|qris|cash|transfer|kemarin|tadi|\d)|[,;]|$)/i)?.[1]
 const removeWords=s=>s.replace(/\b(?:hari ini|tadi|kemarin|pagi|malam|siang|sore|beli|bayar|terima|dapat|pakai|lewat|via|dengan|sebesar|seharga|non[\s-]*tunai|tunai|cash|qris|transfer|debit|gopay|ovo)\b/gi,' ').replace(/^[\s,.;+]+|[\s,.;+]+$/g,'').replace(/\s+/g,' ')
 const items=[]
 let start=0
 for(const p of prices){
  const item=removeWords(clean.slice(start,p.index)).replace(/^(dan|sama|plus)\s+/i,'')
  if(item&&!p.total&&!/^(?:di|dari|ke)\s/i.test(item))items.push(item)
  start=p.end
 }
 const name=(place||items.join(', ')||removeWords(clean)).slice(0,150)
 let category=merchant(place||text).category
 if(category==='Lainnya'){
  if(/\bgaji\b/i.test(text))category='Gaji'
  else if(/\b(makan|roti|nasi|bakso)\b/i.test(text))category='Makan'
  else if(/\b(bensin|parkir|ojek|ongkos)\b/i.test(text))category='Transportasi'
 }
 return {name,category,amount:value||'',type,method,date,items:items.join(', ').slice(0,500)}
}

function quickEntry(){
 show('Catat dengan kalimat','<form id="quickForm" class="grid gap-4"><label>Tulis satu transaksi<textarea id="noteInput" required maxlength="600" class="border p-3 rounded-xl text-base font-normal" rows="4" placeholder="Tadi beli kopi 25rb dan roti 15rb di Indomaret pakai QRIS"></textarea></label><p>Gunakan rb untuk ribu atau jt untuk juta. Tanpa tanggal, Saku memakai hari ini. Teks dibaca di perangkat ini.</p><button class="primary">Periksa draf</button></form>')
 $('quickForm').onsubmit=e=>{
  e.preventDefault()
  const text=$('noteInput').value.trim()
  if(!text)return
  edit({...parseNote(text),sourceText:text})
 }
 $('noteInput').focus()
}
