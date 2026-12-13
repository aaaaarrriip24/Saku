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

;
﻿const $=id=>document.getElementById(id), money=n=>masked?'••••••':'Rp'+n.toLocaleString('id-ID'),today=new Date().toLocaleDateString('sv-SE'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function transactionId(){return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
let db,rows=[],worker
let allMonths=false
try{allMonths=sessionStorage.getItem('saku-list-'+location.pathname)==='all'}catch{}
function setScope(all,notice=''){
 allMonths=all
 try{sessionStorage.setItem('saku-list-'+location.pathname,all?'all':'month')}catch{}
 $('search').value='';$('groupFilter').value='';$('saveNotice').textContent=notice
 render()
}
function monthName(m){
 return new Date(m+'-01T12:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
}
$('month').value=today.slice(0,7)
openLedger()
window.addEventListener('pageshow',e=>{if(e.persisted&&db)refresh()})
document.addEventListener('visibilitychange',()=>{if(db&&!document.hidden)refresh()})

;
function cardSlip(raw){
 return /\b(?:card\s*type|appr\s*code|merchant copy)\b/i.test(raw)&&
 /\b(?:tid|mid|batch|trace|sale|debit|credit)\b/i.test(raw)
}
function cardMerchant(raw){
 const header=raw.split(/\b(?:tid|mid|card\s*type|batch|trace)\s*[:.]/i)[0]
 const lines=header.split('\n').map(l=>l.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi,'').trim())
 const brand=lines.find(l=>/\bsoc[i1][o0]lla\b/i.test(l))
 if(brand){
 const branch=brand.replace(/^.*?soc[i1][o0]lla\s*(?:x\s+)?/i,'').toLowerCase()
 .replace(/\b[a-z]/g,c=>c.toUpperCase())
 return {name:'Sociolla'+(branch?' '+(/\bgresik\b/i.test(header)?branch.replace(/\bGres$/,'Gresik'):branch):''),category:'Kecantikan'}
 }
 const candidates=lines.filter(l=>/[a-z]{3}/i.test(l)&&
 !/^(?:bank\b|bni\b|bca\b|bri\b|mandiri\b|melayani\b|kebanggaan\b|unit\b|jl\b|jalan\b|telp\b|kec\b|kel\b|www\.)|,\s*kel\b|\d{6}/i.test(l))
 const name=(candidates[0]||'').replace(/^merchant(?: name)?\s*:\s*/i,'').slice(0,150)
 return {name,category:name?merchant(name,false).category:'Lainnya'}
}
function merchant(raw,detectCard=true){
 if(detectCard&&cardSlip(raw))return cardMerchant(raw)
 if(/\bfamily\s*mart\b|pt\s+fajar mitra indah/i.test(raw)){
 const store=raw.match(/^\s*store\s*[:.-]\s*([a-z\d .'-]+)/im)?.[1]||''
 const branch=store.trim().toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
 return {name:branch?'FamilyMart '+branch:'FamilyMart',category:'Minimarket'}
 }
 const tea=raw.split('\n').slice(0,8).find(l=>/tong\s*tj?i\s+tea house/i.test(l))
 if(tea)return {name:tea.trim().replace(/tong\s*tj?i/i,'Tong Tji'),category:'Kafe'}
 const headerText=raw.split('\n').slice(0,13).join('\n')
 if(/belut\s+suraba/i.test(headerText)&&/p[o0]\s*er/i.test(headerText))
 return {category:'Makan',name:'Spesial Belut Surabaya H. Poer'}
 if(/rekso nasional food|[mi]cdonal[d0]/i.test(headerText)){
 const branch=/gresik kota ba[ru][uit]/i.test(headerText)?' Gresik Kota Baru':''
 return {category:'Makan',name:"McDonald's"+branch}
 }
 if(/indomar(?:et|co|e\s*1)|001[.\s]?337[.\s]?994[.\s]?6[.\s-]?092/i.test(raw)||
 (/d[i1]mare[tl]|noomarco|noorret/i.test(headerText)&&/total belanja/i.test(raw))){
 const address=headerText.match(/(?:[ji]l\.?\s+)(?:raya\s+)?([a-z ]+?)(?:\s+no\.|,|\n)/i)
 const branch=(address?.[1]||'').trim().toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
 return {category:'Minimarket',name:'Indomaret'+(branch?' '+branch:'')}
 }
 const lines=raw.split(/\r?\n/).map(l=>l.replace(/^[^a-zA-Z]+|[^a-zA-Z0-9]+$/g,'').trim()).filter(Boolean)
 const rules=[
 ['Apotek',/\b(?:apot[ei]k|kimia farma|guardian|k[- ]?24)\b/i],
 ['Minimarket',/\b(?:indomaret|alfamart|alfamidi|minimarket|circle k|super indo)\b/i],
 ['SPBU',/\b(?:spbu|pertamina|shell|vivo energy)\b/i],
 ['Makan',/\b(?:warung|resto|restoran|rumah makan|bakso|kfc|mcdonald\w*|pizza hut)\b/i],
 ['Kafe',/\b(?:kopi|coffee|cafe|kafe|starbucks)\b/i],
 ['Kesehatan',/\b(?:klinik|rumah sakit|laboratorium)\b/i],
 ['Transportasi',/\b(?:gojek|grab|bluebird|kereta api)\b/i]]
 const header=lines.slice(0,10).filter(l=>! /^(?:jl\b|jalan |telp|wa\b|kasir|alamat|invoice|tanggal|customer care|email|terima kasih)/i.test(l))
 for(const line of header){
 if(/\d[.,]\d{3}\s*$/.test(line))continue
 for(const [category,re] of rules){
 const match=line.match(re)
 if(!match)continue
 let name=line.slice(match.index).replace(/\s+/g,' ').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
 if(category==='Apotek'&&/\bk[ -]?2(?:4\b|[04d]\s*k[l1i]ik\b)/i.test(raw))name=name.replace(/^(?:Apot[ei]k )?K[ -]?2\d\b/i,'Apotek K-24')
 return {category,name:name.slice(0,150)}
 }
 }
 const name=header.slice(0,4).find(l=>/^[a-z]{3,}/i.test(l)&&!/^((sub )?total|nominal|pembayaran|transfer|tunai|diskon|kembalian|struk|nota|bukti|transaksi)\b/i.test(l)&&!/[=:]|\d{5}/.test(l))
 return {category:'Lainnya',name:name?.slice(0,150)||''}
}
function classifyExisting(t){
 if(/^QRIS\b/i.test(t.method)||(t.method==='Bank'&&/^QRIS\b/i.test(t.category)))t.method='QRIS'
 else if(['Bank','Dompet digital','Non-tunai'].includes(t.method))t.method='Non Tunai'
 if(!t.photo||!t.raw||t.classified)return t
 const guess=merchant(t.raw)
 if(!t.category||t.category==='Lainnya')t.category=guess.category
 if(guess.name&&(!/[a-z]{3}/i.test(t.name)||t.name===t.raw.trim().split('\n')[0]))t.name=guess.name
 return t
}

;
function groupList(items,row){
 if($('layout').value==='date')return items.map(row).join('')
 const groups=new Map()
 for(const t of items){
 if(!groups.has(t.category))groups.set(t.category,[])
 groups.get(t.category).push(t)
 }
 return [...groups].map(([label,entries])=>{
 const total=kind=>entries.reduce((n,x)=>n+(x.type===kind?x.amount:0),0)
 const out=total('Keluar'),inc=total('Masuk')
 return `<details class="group" open><summary>${esc(label)} (${entries.length})<small>${[out&&'Keluar '+money(out),inc&&'Masuk '+money(inc)].filter(Boolean).join(' · ')}</small></summary>${entries.map(row).join('')}</details>`
 }).join('')
}
function shiftMonth(n){if(n>0)$('month').stepUp();else $('month').stepDown();setScope(false)}
$('month').onchange=()=>setScope(false)
let masked=false
function toggleMask(){
 masked=!masked
 $('mask').innerHTML='<i data-lucide="'+(masked?'eye-off':'eye')+'"></i>'
 $('mask').setAttribute('aria-label',masked?'Tampilkan nominal':'Sembunyikan nominal')
 render()
}
const colors=['#5549df','#13ae97','#ffaf47','#f27391','#7f9af6','#b2bbcf']
function breakdown(all){
 const sums=new Map()
 const expenses=all.filter(t=>t.type==='Keluar')
 for(const x of expenses)sums.set(x.category,(sums.get(x.category)||0)+x.amount)
 const sorted=[...sums].sort((a,b)=>b[1]-a[1])
 const total=expenses.reduce((a,x)=>a+x.amount,0)
 if(!total){$('chart').innerHTML='<div class="donut bg-slate-100"><div><b>0</b>transaksi</div></div><p class="text-slate-500 text-center">Belum ada pengeluaran bulan ini.</p>';return}
 const parts=sorted.slice(0,5)
 if(sorted.length>5)parts.push(['Grup lainnya',sorted.slice(5).reduce((v,x)=>v+x[1],0)])
 let end=0
 const stops=parts.map(([,v],i)=>{
 const start=end;end+=v/total*100
 return colors[i]+' '+start+'% '+end+'%'
 })
 $('chart').innerHTML=`<div class=donut><div><b>${expenses.length}</b>pengeluaran</div></div><div class=legend>${parts.map(([name,n],i)=>`<button ${i===5?'disabled':''} title="${esc(name)}"><em></em><span>${esc(name)}</span><b>${masked?'•••':(n/total*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%'}</b></button>`).join('')}</div>`
 $('chart').querySelector('.donut').style.backgroundImage='conic-gradient('+stops.join(',')+')'
 $('chart').querySelectorAll('.legend em').forEach((dot,i)=>dot.style.backgroundColor=colors[i])
 $('chart').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 $('groupFilter').value=parts[i][0];$('search').value='';render();$('list').parentElement.scrollIntoView({behavior:'smooth'})})
}
function transactionRow(t){
 const incoming=t.type==='Masuk'
 const icons=new Map(Object.entries({Apotek:'pill',Makan:'utensils',Kafe:'coffee',Belanja:'shopping-bag',Minimarket:'shopping-cart',Transportasi:'train-front',Tagihan:'receipt',Hunian:'house',SPBU:'fuel',Kesehatan:'heart-pulse',Gaji:'briefcase-business'}))
 const idx=[...t.category].reduce((a,c)=>a+c.charCodeAt(0),0)%5
 const tone=incoming?'text-emerald-700 bg-emerald-50':['text-indigo-700 bg-indigo-50','text-emerald-700 bg-emerald-50','text-amber-700 bg-amber-50','text-rose-700 bg-rose-50','text-blue-700 bg-blue-50'][idx]
 return `<button class=row onclick="openTransaction(rows[${rows.indexOf(t)}])"><span class="badge ${tone}"><i data-lucide="${icons.get(t.category)||(incoming?'arrow-down-left':'receipt-text')}"></i></span><div class=name>${esc(t.name)}<small>${new Date(t.date+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:allMonths?'numeric':undefined})} · ${esc(t.method)}<span class="md:hidden"> · ${esc(t.category)}</span></small></div><span class=tag>${esc(t.category)}</span><div class="${incoming?'green':'text-slate-900'}">${incoming?'+':'−'}${money(t.amount)}</div></button>`
}
function render(){
 const m=$('month').value||today.slice(0,7)
 $('month').value=m
 const all=rows.filter(t=>t.date.startsWith(m)),sum=k=>all.reduce((v,t)=>v+(t.type===k?t.amount:0),0)
 $('income').textContent=money(sum('Masuk'));$('expense').textContent=money(sum('Keluar'));$('net').textContent=money(sum('Masuk')-sum('Keluar'))
 const selected=$('groupFilter').value
 const scope=allMonths?rows:all
 $('scopeMonth').textContent=monthName(m)+' ('+all.length+')'
 $('scopeAll').textContent='Semua bulan ('+rows.length+')'
 $('scopeMonth').setAttribute('aria-pressed',String(!allMonths))
 $('scopeAll').setAttribute('aria-pressed',String(allMonths))
 const categories=[...new Set(scope.map(t=>t.category))].sort()
 $('groupFilter').innerHTML='<option value="">Semua grup</option>'+categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')
 if(categories.includes(selected))$('groupFilter').value=selected
 const filtered=scope.filter(t=>(!$('groupFilter').value||t.category===$('groupFilter').value)&&[t.name,t.category,t.method,t.type,t.date,t.items].join(' ').toLowerCase().includes($('search').value.toLowerCase()))
 $('visibleCount').textContent=filtered.length+' dari '+rows.length+' transaksi di browser ini'
 $('count').textContent=filtered.length
 $('list').innerHTML=groupList(filtered,transactionRow)||`<div class=empty><i data-lucide=receipt-text></i><b>${scope.length?'Transaksi tidak ditemukan':(allMonths?'Belum ada transaksi':'Belum ada transaksi bulan ini')}</b><p>${scope.length?'Coba kata kunci lain.':'Catat uang tunai, unggah foto struk atau bukti transfer, atau impor CSV rekening.'}</p></div>`
 breakdown(all);lucide.createIcons()
}

;
function refresh(done){
 const r=db.transaction('transactions').objectStore('transactions').getAll()
 r.onerror=()=>alert('Daftar gagal dimuat. Coba muat ulang sebelum memasukkan transaksi lagi.')
 r.onsuccess=()=>{rows=r.result.map(classifyExisting).sort((a,b)=>b.date.localeCompare(a.date));if(done)done();else render()}
}
function save(items,remove=false,updating=false){
 const tx=writeLedger(items,remove,updating)
 tx.oncomplete=()=>{
 $('modal').close()
 const period=items[0].date.slice(0,7)
 const outside=!remove&&period!==$('month').value
 refresh(()=>setScope(allMonths||outside,remove?'Transaksi dihapus.':
 items.length+' transaksi tersimpan di '+monthName(period)+'.'+(outside?' Daftar menampilkan semua bulan. Ringkasan tetap untuk '+monthName($('month').value)+'.':'')))
 }
 tx.onabort=()=>alert('Gagal menyimpan. Periksa ruang penyimpanan browser.')
}
function show(title,html){$('title').textContent=title;$('bodyArea').innerHTML=html;$('modal').showModal()}
const duplicate=(a,b)=>a.id!==b.id&&a.date===b.date&&a.amount===b.amount&&a.type===b.type
function formatRupiahInput(input){
 const format=()=>{
 const value=input.value
 const digits=value.replaceAll('.','')
 const valid=/^\d{1,15}$/.test(digits)&&Number(digits)>0
 input.setCustomValidity(value&&!valid?'Masukkan nominal rupiah bulat dari 1 sampai 999.999.999.999.999.':'')
 if(!valid)return
 const right=value.slice(input.selectionStart).replaceAll('.','').length
 input.value=Number(digits).toLocaleString('id-ID')
 let pos=input.value.length
 for(let n=0;pos&&n<right;)if(input.value[--pos]!=='.')n++
 input.setSelectionRange(pos,pos)
 }
 input.addEventListener('beforeinput',e=>{
 const i=input.selectionStart
 if(i!==input.selectionEnd)return
 if(e.inputType==='deleteContentBackward'&&input.value[i-1]==='.')input.setSelectionRange(i-2,i)
 if(e.inputType==='deleteContentForward'&&input.value[i]==='.')input.setSelectionRange(i,i+2)
 })
 input.addEventListener('input',format)
 format()
}
function edit(t={},raw=''){
 const m=$('month').value
 show(t.id?'Edit transaksi':t.photo?'Periksa bukti':t.sourceText?'Periksa draf':'Catat transaksi',`<form id=entry>
 ${t.photo?'<div class=proof><p>Periksa nominal, tanggal dan arah transaksi. Foto disimpan bersama catatan.</p><img id=preview><details><summary>Teks hasil pindai</summary>'+esc(raw||t.raw||'Tidak terbaca')+'</details></div>':''}
 ${t.sourceText?'<p class="break-words">'+esc(t.sourceText)+'</p>':''}
 <label>Jenis<select required name=type><option>Keluar</option><option>Masuk</option><option disabled value="">Pilih arah transaksi</option></select></label>
 <label>Nominal (Rp)<input required name=amount type=text inputmode=numeric autocomplete=off placeholder="50.000"></label>
 <label>Keterangan / nama toko<input required name=name maxlength=150 placeholder="Contoh: Makan siang"></label>
 <label>Tanggal<input required type=date name=date></label>
 <label>Metode<select required name=method><option>Tunai</option><option>Non Tunai</option><option>QRIS</option><option hidden disabled value="">Pilih metode</option></select></label>
 <label>Grup (kategori)<input name=category list=cats placeholder=Lainnya></label><datalist id=cats>${[...new Set(['Kecantikan','Apotek','Minimarket','SPBU','Kafe','Makan','Transportasi','Belanja','Tagihan','Gaji','Hiburan','Kesehatan',...rows.map(t=>t.category)])].map(x=>'<option>'+x+'</option>').join('')}</datalist>
 ${t.photo||t.sourceText||t.items?'<label>Rincian barang (opsional)<input name=items maxlength=500 placeholder="Contoh: kopi, roti"></label>':''}
 ${!t.id&&(t.photo||t.sourceText)?'<div class="assist grid gap-2"><small class="text-slate-600" role=status></small><button type=button class=outlineBtn hidden>Periksa dengan Gemini</button><div class="suggestions grid gap-2"></div></div>':''}
 <button class=primary>Simpan transaksi</button>${t.id?'<button type=button class=red id=del>Hapus transaksi</button>':''}</form>`)
 const f=$('entry')
 if(t.photo){const u=URL.createObjectURL(t.photo);$('preview').src=u;$('modal').addEventListener('close',()=>URL.revokeObjectURL(u),{once:true})}
 for(const [k,v] of Object.entries({date:m===today.slice(0,7)?today:m+'-01',...t}))if(f.elements.namedItem(k))f.elements.namedItem(k).value=v
 formatRupiahInput(f.elements.amount)
 prepareReview(f,t)
 if(t.id)$('del').onclick=()=>{if(confirm('Hapus transaksi ini?'))save([t],true)}
 f.onsubmit=e=>{
 e.preventDefault()
 const x={id:transactionId(),raw,...t,...Object.fromEntries(new FormData(f))}
 x.classified=true;x.amount=Number(x.amount.replaceAll('.',''));x.category=x.category.trim()||'Lainnya'
 if(!x.name.trim())return alert('Isi keterangan.')
 if(rows.some(y=>duplicate(x,y))&&!confirm('Jenis, tanggal dan nominal sama dengan transaksi lain. Tetap simpan?'))return
 save([x],false,!!t.id)
 }
}

;
﻿// Local parsing for a single transaction. Leave ambiguous fields editable.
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

;
﻿async function prepareReview(form,t){
 const panel=form.querySelector('.assist')
 if(!panel)return
 const status=panel.querySelector('small')
 const button=panel.querySelector('button')
 if(location.protocol==='file:'){
  status.textContent='Demo offline menggunakan pembacaan lokal.'
  return
 }
 let config
 try{
  config=await (await fetch('/api/draft',{signal:AbortSignal.timeout(5000)})).json()
 }catch{status.textContent='Server AI belum tersedia. Periksa draf lokal.';return}
 if(!config.enabled){
  status.textContent='Mode lokal · Gemini belum diaktifkan pada server'+(config.lan?' LAN.':'.')
  return
 }
 button.hidden=false
 status.textContent='Opsional · Gemini dapat membantu jika ada kolom kosong atau hasil meragukan.'
 button.onclick=async()=>{
  if(!confirm('Kirim '+(t.photo?'foto bukti':'kalimat transaksi')+' ini ke Google Gemini melalui server Saku? Data bisa berisi informasi pribadi dan penggunaan API bisa dikenakan biaya.'+(config.lan?' Jaringan lokal ini memakai HTTP tanpa enkripsi.':'')))return
  const headers={'Content-Type':'application/json'}
  if(config.lan){
   const token=prompt('Masukkan token akses AI Saku untuk jaringan lokal.')
   if(!token)return
   headers['X-Saku-Token']=token
  }
  const controller=new AbortController()
  const cancel=()=>controller.abort()
  const modal=$('modal')
  modal.addEventListener('close',cancel,{once:true})
  const send=button.onclick
  button.onclick=cancel
  button.textContent='Batalkan pemeriksaan'
  const started=Date.now()
  const timer=setInterval(()=>{
   status.textContent='Menunggu Gemini · '+Math.floor((Date.now()-started)/1000)+' detik. Draf lokal tetap bisa diedit.'
  },1000)
  const suggestions=panel.querySelector('.suggestions')
  suggestions.replaceChildren()
  status.textContent='Memeriksa dengan Gemini…'
  try{
   const body=t.photo?{image:await jpegData(t.photo)}:{text:t.sourceText,today:new Date().toLocaleDateString('sv-SE')}
   if(!form.isConnected||!$('modal').open)return
   const res=await fetch('/api/draft',{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(50000)])})
   if(!res.ok){
    const info=await res.json().catch(()=>({}))
    throw Error(info.error||String(res.status))
   }
   const draft=await res.json()
   const names={type:'Jenis',amount:'Nominal',name:'Keterangan',date:'Tanggal',method:'Metode',category:'Grup',items:'Barang'}
   for(const [k,title] of Object.entries(names)){
    const field=form.elements.namedItem(k)
    const v=draft[k]
    if(k==='amount'){
     if(!Number.isSafeInteger(v)||v<=0||v>999999999999999)continue
    }else if(typeof v!=='string'||!v.trim()||v.length>(k==='items'?500:150))continue
    if(k==='date'&&parseDate(v)!==v)continue
    if(k==='type'&&!['Masuk','Keluar'].includes(v))continue
    if(k==='method'&&!['Tunai','Non Tunai','QRIS'].includes(v))continue
    const formatted=k==='amount'?v.toLocaleString('id-ID'):v
    if(field.value===formatted)continue
    const apply=document.createElement('button')
    apply.type='button'
    apply.className='outlineBtn text-left break-all'
    apply.textContent='Gunakan '+title.toLowerCase()+' · '+formatted
    apply.onclick=()=>{
     field.value=String(v)
     field.dispatchEvent(new Event('input',{bubbles:true}))
     apply.remove()
     if(!suggestions.children.length)status.textContent='Periksa kembali draf sebelum menyimpan.'
    }
    suggestions.append(apply)
   }
   status.textContent=suggestions.children.length?'Pilih saran yang sesuai untuk mengganti kolom.':'Tidak ada saran baru yang dapat dipakai. Periksa draf lokal.'
  }catch(err){
   const messages={
    '403':'Token akses LAN tidak sesuai.', '413':'Foto terlalu besar. Potong dulu bagian struk.',
    busy:'Pemeriksaan lain masih berjalan.',quota:'Batas permintaan Gemini tercapai. Periksa kuota atau coba lagi nanti.',
    key:'Google menolak akses. Periksa kunci API di server.', model:'Model Gemini tidak tersedia.',
    request:'Google menolak permintaan. Periksa konfigurasi dan format input.',
    timeout:'Gemini melewati batas waktu.',provider:'Layanan Gemini sedang terganggu.',
    network:'Server Saku tidak dapat terhubung ke Gemini.',format:'Format jawaban Gemini tidak sesuai.',
    empty:'Gemini tidak memberikan hasil.',AbortError:'Pemeriksaan dibatalkan.',TimeoutError:'Server Saku belum merespons.'
   }
   status.textContent=(messages[err.name]||messages[err.message]||'Pemeriksaan gagal. Periksa koneksi ke Saku.')+' Draf lokal tetap tersedia.'
  }finally{
   clearInterval(timer)
   modal.removeEventListener('close',cancel)
   button.onclick=send
   button.textContent='Periksa dengan Gemini'
  }
 }
}

async function jpegData(file){
 const img=await createImageBitmap(file)
 try{
  const scale=Math.min(1,2000/Math.max(img.width,img.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(img.width*scale)
  canvas.height=Math.round(img.height*scale)
  const context=canvas.getContext('2d')
  context.fillStyle='white'
  context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(img,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',.89).split(',')[1]
 }finally{img.close()}
}

;
function parseDate(s){
 const months='jan feb mar apr mei jun jul agu sep okt nov des'.split(' ')
 s=s.replace(/\b(\d{1,2})\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\s+(\d{4})\b/i,(_,d,m,y)=>d+'/'+(1+months.indexOf(m.toLowerCase()))+'/'+y)
 const p=s.match(/\b(\d{1,4})[.\/-](\d{1,2})[.\/-](\d{2,4})\b/)
 if(!p)return ''
 let [,d,m,y]=p;if(d.length===4)[d,y]=[y,d]
 const v=[y.length===2?'20'+y:y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')
 const dt=new Date(v+'T00:00:00Z')
 return !isNaN(dt)&&dt.toISOString().startsWith(v)?v:''
}
function amount(s){
 const n=String(s||'').replace(/rp\.?|\s/gi,'').replace(/[.,]00$/,'')
 return /^(\d+|\d{1,3}([.,]\d{3})+)$/.test(n)?Number(n.replace(/[.,]/g,'')):0
}
function paperNote(raw){
 return /jenis makanan|atas kehadiran anda|belut suraba/i.test(raw)&&!/cashless|total belanja|kembalian/i.test(raw)
}
// Label frequencies adapted from CORD v2, Park et al., NAVER CLOVA. https://huggingface.co/datasets/naver-clova-ix/cord-v2 (https://creativecommons.org/licenses/by/4.0/)
function cordRole(line){
 const key=line.toLowerCase().replace(/\b(?:rp|idr)\b/g,'').replace(/[^a-z]/g,'')
 return Object.hasOwn(cordLabels,key)?cordLabels[key][0]:''
}
function receiptAmount(raw){
 if(paperNote(raw))return {note:'Nota manual. Periksa kotak TOTAL dan isi nominal sesuai tulisan tangan.'}
 let electronic
 let paid,change,total,grand,transfer,hasChange=false
 for(let line of raw.split('\n')){
 line=line.trim().replace(/^t0tal\b/i,'Total').replace(/^total\s+sa[rl]es\b/i,'Total Sales')
 .replace(/\btuna[l1it]\b/gi,'Tunai')
 .replace(/^((?:total|tunai|kembali(?:an)?)\s*:?\s*(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+)\s+[^\d]+$/i,'$1')
 const role=cordRole(line)
 if(role&&/^\d/.test(line))line=line.replace(/^(\d[\d.,]*)\s+([a-z].*)$/i,'$2 $1')
 const label=line.toLowerCase().replace(/[^a-z]/g,'')
 const isChange=role==='changeprice'||/kembali|changes?$/.test(label)
 if(isChange)hasChange=true
 const match=line.match(/(?:^|[^\d.,])(\d+(?:\s*[.,]\s*\d{3})*(?:[.,]00)?)\s*(?:,-)?\s*$/)
 if(!match)continue
 const n=amount(match[1])
 if(!Number.isSafeInteger(n)||(!n&&!/^0(?:[.,]00)?$/.test(match[1])))continue
 if(isChange)change=n
 else if(/diskon|discount|hemat|poin/.test(label))continue
 else if(/subtotal/.test(label))continue
 
 else if(/nontuna[itl]|cashless/.test(label))electronic=n
 else if(role==='cashprice')paid=n
 else if(role==='total_price'||/^totalqty$/.test(label)&&/qty\s*\d+([.,]00)?\s+\d{1,3}[.,]\d{3}/i.test(line))total=n
 else if(/grandtotal|totalbayar|totalakhir|totalbelanja|thertot.*pajak/.test(label))grand=n
 else if(/total(?:r[po])?$/.test(label))total=n
 else if(/(?:tunai|cash|bayar|pembayaran|uangditerima)(?:rp)?$/.test(label))paid=n
 else if(/nominal|jumlahtransfer/.test(label))transfer=n
 }
 if(electronic&&!paid){
 const final=grand||total
 if(final&&final!==electronic)return {note:'Total dan pembayaran non-tunai berbeda. Periksa potongan atau pembayaran terpisah.'}
 return {value:electronic,note:'Pembayaran non-tunai '+money(electronic)+(final?' cocok dengan total struk.':'. Periksa total struk.')}
 }
 const items=Array.from(raw.matchAll(/^\s*([\d.,]+)\s*[x×]\s*(\d+)[^\d\r\n]{0,8}([\d.,]+)\s*$/gim))
 if(total&&paid>=total&&items.length>=2&&items.every(m=>amount(m[1])*Number(m[2])===amount(m[3]))&&
 items.reduce((sum,m)=>sum+amount(m[3]),0)===total&&hasChange&&change!==paid-total&&!/donasi|sumbangan/i.test(raw)){
 return {value:total,cash:true,note:'Total '+money(total)+' cocok dengan jumlah harga barang. Kembalian terbaca kurang jelas. Perkiraan kembalian '+money(paid-total)+'.'}
 }
 if(paid>change){
 const value=paid-change
 return {value,note:'Tunai '+money(paid)+' − kembalian '+money(change)+' = '+money(value)+'.'+(total&&total!==value?' Selisih dari total struk '+money(total)+' sebesar '+money(Math.abs(value-total))+'. Periksa biaya tambahan atau donasi.':''),cash:true}
 }
 if(hasChange&&(!grand&&!total||paid!==undefined&&change!==undefined))return {note:'Uang tunai atau kembalian belum terbaca jelas. Isi nominal bersih secara manual.'}
 const value=grand||total||transfer
 return {value,note:value?'Nominal terbaca '+money(value)+'. Cocokkan dengan bukti.':'Total akhir belum terbaca. Isi nominal secara manual.'}
}
function storeQR(raw){
 if(!/total|sub\s*total|kasir|cashier/i.test(raw)||/sumber dana|merchant pan|pembayaran berhasil/i.test(raw))return ''
 const line=raw.split('\n').reverse().find(l=>/\b[qo0]\s*r\s*[i1l]\s*[s5]\b/i.test(l)&&
 !/promo|diskon|hemat|cashback/i.test(l)&&/(?:\d[.,]?\d{3}|bca|mandiri|bni|bri)\b/i.test(l))
 return line?'QRIS':''
}
function transferDetails(raw,incoming){
 if(!incoming&&storeQR(raw))return
 if(!incoming&&/kembal\s*ian/i.test(raw))return
 const qris=/\bQR(?:IS| bayar)\b|merchant pan/i.test(raw)
 if(!incoming&&!qris&&!/transfer (?:berhasil|masuk)|sumber dana/i.test(raw))return
 const lines=raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 function field(pattern){
 const i=lines.findIndex(l=>pattern.test(l))
 if(i<0)return ''
 return lines[i].replace(pattern,'').trim()||lines[i+1]||''
 }
 const recipient=field(/^(?:nama )?penerima\b\s*:?\s*/i)
 const sender=field(/^(?:sumber dana|(?:nama )?pengirim)\b\s*:?\s*/i)
 const failed=/\b(?:gagal|pending|dibatalkan|diproses|tertunda)\b/i.test(raw)
 const total=field(/^total transaksi\b\s*:?\s*/i)
 const nominal=field(/^(?:nominal(?: transfer)?|jumlah transfer|jumlah diterima)\b\s*:?\s*/i)
 const value=failed?0:amount(nominal||(!/biaya (?:admin|transfer)/i.test(raw)?total:''))
 const type=incoming||/transfer masuk/i.test(raw)?'Masuk':''
 const channel=qris?'QRIS':'Transfer'
 const describe=direction=>direction==='Masuk'
 ?{name:channel+(sender?' dari '+sender:'')+(recipient?' ke '+recipient:''),category:channel+' masuk'}
 :{name:channel+(recipient?' ke '+recipient:''),category:direction?channel+' keluar':channel}
 const note=failed?'Status belum berhasil. Periksa mutasi sebelum mencatat.':
 (value?'Nominal bukti '+money(value)+'. ':'Nominal belum jelas. ')+(recipient?'Penerima '+recipient+'. ':'')+'Cocokkan dengan mutasi rekening sebelum menyimpan.'
 return {type,value,note,describe,qris}
}

;
async function readSmallDate(ocr,input,first){
 if(!/tanggal\s*:/i.test(first)||!parseDate(first))return ''
 const img=await createImageBitmap(input)
 try{
 const {width:w,height:h}=img
 if(w>600||h>1600)return ''
 const canvas=document.createElement('canvas')
 canvas.width=w*3;canvas.height=h*.36*3
 const ctx=canvas.getContext('2d')
 ctx.drawImage(img,0,0,w*3,h*3)
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
 const data=pixels.data
 for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=data[i+1]<160?0:255
 ctx.putImageData(pixels,0,0)
 const retry=(await ocr.recognize(canvas,{tessedit_pageseg_mode:'6'})).data.text
 return parseDate(retry.split('\n').find(l=>/tanggal\s*:/i.test(l))||'')
 }finally{img.close()}
}
async function refineReceipt(ocr,input,first){
 // Avoid a second OCR pass on clear receipts and banking screenshots.
 if(!window.createImageBitmap||transferDetails(first,false))return first
 const narrow=/total belanja|belut suraba|cdonal|nasional food/i.test(first)
 const shadows=!narrow&&!receiptAmount(first).value&&/sales receipt|changes?\b|total paid|cashier|harga sudah|family\s*mart/i.test(first)
 if(!narrow&&!shadows&&
 (receiptAmount(first).value||!/(?:npwp|cashless|non tun|net sales|pajak|qty item)/i.test(first)))return first
 const img=await createImageBitmap(input)
 try{
 const {width:w,height:h}=img
 if(h<=w)return first
 const c=document.createElement('canvas'),zoom=Math.min(2,2600/h)
 c.width=w*(shadows ? .65 : .61)*zoom;c.height=h*zoom
 const ctx=c.getContext('2d')
 if(shadows&&'filter' in ctx){
 // Estimate local paper brightness so creases do not become dark text.
 ctx.drawImage(img,-w*.175*zoom,0,w*zoom,h*zoom)
 const pixels=ctx.getImageData(0,0,c.width,c.height)
 ctx.filter='blur(14px)'
 ctx.drawImage(c,0,0)
 const bg=ctx.getImageData(0,0,c.width,c.height).data
 const data=pixels.data
 for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=255+4*(data[i+1]-bg[i+1])
 ctx.putImageData(pixels,0,0)
 }else{
 ctx.filter='grayscale(1) contrast(180%)'
 ctx.drawImage(img,w*.195,0,w*.61,h,0,0,c.width,c.height)
 }
 const second=(await ocr.recognize(c,{tessedit_pageseg_mode:'6'})).data.text
 if(!second.trim())return first
 const a=receiptAmount(first),b=receiptAmount(second)
 if(a.value&&(!b.value||a.value!==b.value))return first
 return second+'\n--- Foto utuh ---\n'+first
 }finally{img.close()}
}

;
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

;
$('csv').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return
 const parsed=Papa.parse(await file.text(),{skipEmptyLines:'greedy',delimitersToGuess:[',',';','\t']})
 const [header,...data]=parsed.data
 if(!header||parsed.errors.length||!data.length)return alert('CSV perlu baris judul dan data dengan pemisah koma, titik koma atau tab.')
 const fields=['Tanggal','Keterangan','Debit','Kredit','Nominal bertanda']
 show('Impor mutasi',`<p>Pilih kolom untuk bulan ${$('month').value}. Gunakan debit dan kredit atau nominal bertanda (negatif untuk pengeluaran). Tanggal DD/MM/YYYY atau YYYY-MM-DD.</p>`+fields.map((label,i)=>`<label>${label}<select id=c${i}><option value="">—</option>${header.map((v,j)=>`<option value="${j}">${esc(v)}</option>`).join('')}</select></label>`).join('')+'<button id=review class=primary>Periksa transaksi</button><div id=batch></div>')
 ;[/tanggal|date/i,/keterangan|description|uraian|nama/i,/debit|debet|keluar/i,/kredit|credit|masuk/i,/nominal|amount/i].forEach((r,i)=>{const j=header.findIndex(x=>r.test(x));if(j>=0)$('c'+i).value=j;$('c'+i).onchange=()=>$('batch').innerHTML=''})
 $('review').onclick=()=>{
 const cols=fields.map((_,i)=>$('c'+i).value),used=cols.filter(Boolean)
 if(!cols[0]||!cols[1]||new Set(used).size!==used.length||!(cols[4]?(!cols[2]&&!cols[3]):(cols[2]&&cols[3])))return alert('Cek pemetaan kolom. Pilih satu format nominal saja.')
 const batch=[],m=$('month').value
 let outside=0,bad=0
 for(const line of data){
 const [d,name,db,cr,n]=cols.map(c=>line[c]?.trim()||''),date=parseDate(d)
 if(date&&!date.startsWith(m)){outside++;continue}
 const debit=amount(db),credit=amount(cr),a=cols[4]?amount(n.replace(/^[+-]/,'')):debit+credit
 if(line.length!==header.length||!date||!name||!Number.isSafeInteger(a)||!a||debit&&credit||[db,cr].some(v=>!amount(v)&&!/^(-|0([.,]00)?)?$/.test(v))){bad++;continue}
 const x={id:transactionId(),name,date,amount:a,type:debit||n.startsWith('-')?'Keluar':'Masuk',method:/\bQRIS\b/i.test(name)?'QRIS':'Non Tunai',category:'Lainnya'}
 batch.push({x,dupe:rows.some(y=>duplicate(x,y))||batch.some(y=>duplicate(x,y.x))})
 }
 $('batch').innerHTML=`<p>${batch.length} terbaca · ${outside} di luar bulan · ${bad} tidak valid. Hapus centang transfer antar rekening sendiri.</p>`+batch.map(({x,dupe},i)=>`<label class=choice><input type=checkbox id=r${i} ${dupe?'':'checked'}> ${x.date} · ${esc(x.name)} · ${x.type} ${money(x.amount)} ${dupe?'(mungkin ganda)':''}</label>`).join('')+'<button class=primary id=commit>Simpan pilihan</button>'
 $('commit').onclick=()=>{const selected=batch.filter((_,i)=>$('r'+i).checked).map(v=>v.x);if(selected.length)save(selected);else alert('Pilih transaksi terlebih dahulu.')}
 }
}
function backup(){
 if(!rows.length)return alert('Belum ada transaksi untuk diekspor.')
 const csv=Papa.unparse(rows.map(t=>({Tanggal:t.date,Keterangan:t.name,Debit:t.type==='Keluar'?t.amount:0,Kredit:t.type==='Masuk'?t.amount:0,Kategori:t.category,Metode:t.method})),{escapeFormulae:true})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));a.download='Saku-'+today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}

;
const cordLabels={
  "amountdue": [
    "total_price",
    6
  ],
  "bayar": [
    "cashprice",
    10
  ],
  "bca": [
    "creditcardprice",
    3
  ],
  "bcacard": [
    "creditcardprice",
    5
  ],
  "bcadb": [
    "creditcardprice",
    2
  ],
  "card": [
    "creditcardprice",
    16
  ],
  "cash": [
    "cashprice",
    351
  ],
  "cashchange": [
    "changeprice",
    4
  ],
  "cashidr": [
    "cashprice",
    28
  ],
  "cashtendered": [
    "cashprice",
    28
  ],
  "cg": [
    "changeprice",
    13
  ],
  "change": [
    "changeprice",
    269
  ],
  "changed": [
    "changeprice",
    43
  ],
  "changedue": [
    "changeprice",
    42
  ],
  "changing": [
    "changeprice",
    2
  ],
  "creditcard": [
    "creditcardprice",
    2
  ],
  "customerchange": [
    "changeprice",
    4
  ],
  "customerpaidcash": [
    "cashprice",
    4
  ],
  "debetcard": [
    "creditcardprice",
    8
  ],
  "debit": [
    "creditcardprice",
    9
  ],
  "debitbca": [
    "creditcardprice",
    11
  ],
  "debitcard": [
    "creditcardprice",
    8
  ],
  "dineintotal": [
    "total_price",
    8
  ],
  "du": [
    "total_price",
    8
  ],
  "due": [
    "total_price",
    19
  ],
  "edc": [
    "creditcardprice",
    2
  ],
  "emoney": [
    "emoneyprice",
    2
  ],
  "flazz": [
    "emoneyprice",
    4
  ],
  "gopay": [
    "emoneyprice",
    13
  ],
  "gopaystaticqr": [
    "emoneyprice",
    5
  ],
  "grandtotal": [
    "total_price",
    102
  ],
  "items": [
    "menuqty_cnt",
    53
  ],
  "itemspurchased": [
    "menuqty_cnt",
    2
  ],
  "jumlah": [
    "total_price",
    2
  ],
  "jumlahitem": [
    "menuqty_cnt",
    9
  ],
  "kartu": [
    "creditcardprice",
    2
  ],
  "kembali": [
    "changeprice",
    69
  ],
  "kembalian": [
    "changeprice",
    40
  ],
  "kupon": [
    "total_etc",
    2
  ],
  "mandiri": [
    "creditcardprice",
    3
  ],
  "master": [
    "creditcardprice",
    5
  ],
  "megaofflineeft": [
    "creditcardprice",
    2
  ],
  "no": [
    "menuqty_cnt",
    2
  ],
  "nontunai": [
    "creditcardprice",
    3
  ],
  "nooflines": [
    "menutype_cnt",
    2
  ],
  "ovo": [
    "emoneyprice",
    3
  ],
  "paycash": [
    "cashprice",
    16
  ],
  "qt": [
    "menuqty_cnt",
    3
  ],
  "qty": [
    "menuqty_cnt",
    10
  ],
  "qtys": [
    "menuqty_cnt",
    2
  ],
  "takeawaytotal": [
    "total_price",
    2
  ],
  "tcash": [
    "emoneyprice",
    7
  ],
  "tcashdisc": [
    "total_etc",
    2
  ],
  "tendered": [
    "cashprice",
    7
  ],
  "tl": [
    "total_price",
    23
  ],
  "total": [
    "total_price",
    547
  ],
  "totalamount": [
    "total_price",
    2
  ],
  "totalbelanja": [
    "total_price",
    7
  ],
  "totalgrand": [
    "total_price",
    2
  ],
  "totalhero": [
    "total_price",
    2
  ],
  "totalitems": [
    "menuqty_cnt",
    6
  ],
  "totalqty": [
    "menuqty_cnt",
    17
  ],
  "totalqtypcs": [
    "menuqty_cnt",
    6
  ],
  "totalsales": [
    "total_price",
    9
  ],
  "tunai": [
    "cashprice",
    60
  ],
  "uangkembali": [
    "changeprice",
    4
  ],
  "visa": [
    "creditcardprice",
    3
  ],
  "vmbbca": [
    "creditcardprice",
    3
  ],
  "voucherpayment": [
    "total_etc",
    2
  ]
}
;
!function(f){typeof module!='undefined'&&typeof exports=='object'?module.exports=f():typeof define!='undefined'&&define.amd?define(f):(typeof self!='undefined'?self:this).fflate=f()}(function(){var _e={};"use strict";_e.deflate=xt,_e.deflateSync=zt,_e.inflate=St,_e.inflateSync=At,_e.gzip=Tt,_e.compress=Tt,_e.gzipSync=It,_e.compressSync=It,_e.gunzip=Ft,_e.gunzipSync=qt,_e.zlib=jt,_e.zlibSync=Gt,_e.unzlib=Bt,_e.unzlibSync=Ht,_e.gzip=Tt,_e.compress=Tt,_e.decompress=Vt,_e.decompressSync=Yt,_e.strToU8=tn,_e.strFromU8=nn,_e.zip=mn,_e.zipSync=bn,_e.unzip=Sn,_e.unzipSync=An;var t=(typeof module!='undefined'&&typeof exports=='object'?function(_f){"use strict";var e,t,r,n=";var __w=require('worker_threads');__w.parentPort.on('message',function(m){onmessage({data:m})}),postMessage=function(m,t){__w.parentPort.postMessage(m,t)},close=process.exit;self=global";try{e=require("worker_threads"),t=e.Worker,r=e.isMarkedAsUntransferable}catch(e){}_f.default=t?function(e,o,s,a){var u=!1,i=new t(e+n,{eval:!0}).on("error",function(e){return a(e,null)}).on("message",function(e){return a(null,e)}).on("exit",function(e){e&&!u&&a(Error("exited with code "+e),null)});return i.postMessage(s),i.postMessage=function(e,n){r&&n&&(n=n.filter(function(e){return!r(e)})),t.prototype.postMessage.call(i,e,n)},i.terminate=function(){return u=!0,t.prototype.terminate.call(i)},i}:function(e,t,r,n){setImmediate(function(){return n(Error("async operations unsupported - update to Node 12+ (or Node 10-11 with the --experimental-worker CLI flag)"),null)});var o=function(){};return{terminate:o,postMessage:o}};return _f}:function(_f){"use strict";var e={};_f.default=function(r,t,s,a){var n=new Worker(e[t]||(e[t]=URL.createObjectURL(new Blob([r+';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'],{type:"text/javascript"}))));return n.onmessage=function(e){var r=e.data,t=r.$e$;if(t){var s=Error(t[0]);s.code=t[1],s.stack=t[2],a(s,null)}else a(null,r)},n.postMessage(s),n};return _f})({}),n=Uint8Array,r=Uint16Array,e=Int32Array,i=new n([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),o=new n([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),s=new n([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),a=function(t,n){for(var i=new r(31),o=0;o<31;++o)i[o]=n+=1<<t[o-1];var s=new e(i[30]);for(o=1;o<30;++o)for(var a=i[o];a<i[o+1];++a)s[a]=a-i[o]<<5|o;return{b:i,r:s}},u=a(i,2),h=u.b,f=u.r;h[28]=258,f[258]=28;for(var c=a(o,0),l=c.b,p=c.r,v=new r(32768),d=0;d<32768;++d){var g=(43690&d)>>1|(21845&d)<<1;v[d]=((65280&(g=(61680&(g=(52428&g)>>2|(13107&g)<<2))>>4|(3855&g)<<4))>>8|(255&g)<<8)>>1}var y=function(t,n,e){for(var i=t.length,o=0,s=new r(n);o<i;++o)t[o]&&++s[t[o]-1];var a,u=new r(n);for(o=1;o<n;++o)u[o]=u[o-1]+s[o-1]<<1;if(e){a=new r(1<<n);var h=15-n;for(o=0;o<i;++o)if(t[o])for(var f=o<<4|t[o],c=n-t[o],l=u[t[o]-1]++<<c,p=l|(1<<c)-1;l<=p;++l)a[v[l]>>h]=f}else for(a=new r(i),o=0;o<i;++o)t[o]&&(a[o]=v[u[t[o]-1]++]>>15-t[o]);return a},m=new n(288);for(d=0;d<144;++d)m[d]=8;for(d=144;d<256;++d)m[d]=9;for(d=256;d<280;++d)m[d]=7;for(d=280;d<288;++d)m[d]=8;var b=new n(32);for(d=0;d<32;++d)b[d]=5;var w=y(m,9,0),x=y(m,9,1),z=y(b,5,0),k=y(b,5,1),M=function(t){for(var n=t[0],r=1;r<t.length;++r)t[r]>n&&(n=t[r]);return n},S=function(t,n,r){var e=n/8|0;return(t[e]|t[e+1]<<8)>>(7&n)&r},A=function(t,n){var r=n/8|0;return(t[r]|t[r+1]<<8|t[r+2]<<16)>>(7&n)},D=function(t){return(t+7)/8|0},C=function(t,r,e){return(null==r||r<0)&&(r=0),(null==e||e>t.length)&&(e=t.length),new n(t.subarray(r,e))};_e.FlateErrorCode={UnexpectedEOF:0,InvalidBlockType:1,InvalidLengthLiteral:2,InvalidDistance:3,StreamFinished:4,NoStreamHandler:5,InvalidHeader:6,NoCallback:7,InvalidUTF8:8,InvalidExtraField:9,InvalidDate:10,FilenameTooLong:11,StreamFinishing:12,InvalidZipData:13,UnknownCompressionMethod:14,CommentTooLong:15};var T=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","invalid extra field","date not in range 1980-2099","filename too long","stream finishing","invalid zip data","comment too long"],I=function(t,n,r){var e=Error(n||T[t]);if(e.code=t,Error.captureStackTrace&&Error.captureStackTrace(e,I),!r)throw e;return e},U=function(t,r,e,a){var u=t.length,f=a?a.length:0,c=8*u,p=!e,v=r.i,d=p||2!=v,g=r.f||0,m=r.p||0,b=r.b||0,w=r.l,z=r.d,T=r.m,U=r.n;if(!u||g&&!w)return p?new n(0):e.subarray(0,r.b||0);p&&(e=new n(3*u));var O=function(t){var r=e.length;if(t>r){var i=new n(Math.max(2*r,t));i.set(e),e=i}};do{if(!w){g=S(t,m,1);var F=S(t,m+1,3);if(m+=3,!F){var q=t[(V=D(m)+4)-4]|t[V-3]<<8,E=V+q;if(E>u){v&&I(0);break}d&&O(b+q),e.set(t.subarray(V,Math.min(E,V+e.length-b)),b),r.b=b+=q,r.p=m=8*E,r.f=g;continue}if(1==F)w=x,z=k,T=9,U=5;else if(2==F){var Z=S(t,m,31)+257,j=S(t,m+10,15)+4,G=Z+S(t,m+5,31)+1;m+=14;for(var $=new n(G),L=new n(19),B=0;B<j;++B)L[s[B]]=S(t,m+3*B,7);m+=3*j;var H=M(L),N=(1<<H)-1,P=y(L,H,1);for(B=0;B<G;){var V,Y=P[S(t,m,N)];if(m+=15&Y,(V=Y>>4)<16)$[B++]=V;else{var J=0,K=0;for(16==V?(K=3+S(t,m,3),m+=2,J=$[B-1]):17==V?(K=3+S(t,m,7),m+=3):18==V&&(K=11+S(t,m,127),m+=7);K--;)$[B++]=J}}var Q=$.subarray(0,Z),R=$.subarray(Z);T=M(Q),U=M(R),w=y(Q,T,1),z=y(R,U,1)}else I(1);if(m>c){v&&I(0);break}}d&&O(b+131072);for(var W=(1<<T)-1,X=(1<<U)-1,_=m;;_=m){var tt=(J=w[A(t,m)&W])>>4;if((m+=15&J)>c){v&&I(0);break}if(J||I(2),tt<256)e[b++]=tt;else{if(256==tt){_=m,w=null;break}var nt=tt-254;tt>264&&(nt=S(t,m,(1<<(it=i[B=tt-257]))-1)+h[B],m+=it);var rt=z[A(t,m)&X],et=rt>>4;if(rt||I(3),m+=15&rt,R=l[et],et>3){var it=o[et];R+=A(t,m)&(1<<it)-1,m+=it}if(m>c){v&&I(0);break}d&&O(b+131072);var ot=b+nt;if(b<R){var st=f-R,at=Math.min(R,ot);for(st+b<0&&I(3);b<at;++b)e[b]=a[st+b]}for(;b<ot;++b)e[b]=e[b-R]}}r.l=w,r.p=_,r.b=b,r.f=g,w&&(g=1,r.m=T,r.d=z,r.n=U)}while(!g&&(d||b<e.length));return b!=e.length&&p?C(e,0,b):e.subarray(0,b)},O=function(t,n,r){var e=n/8|0;t[e]|=r<<=7&n,t[e+1]|=r>>8},F=function(t,n,r){var e=n/8|0;t[e]|=r<<=7&n,t[e+1]|=r>>8,t[e+2]|=r>>16},q=function(t,e){for(var i=[],o=0;o<t.length;++o)t[o]&&i.push({s:o,f:t[o]});var s=i.length,a=i.slice();if(s<=1){var u=s&&i[0].s,h=new n(u+1);return h[u]=1,{t:h,l:1}}i.sort(function(t,n){return t.f-n.f}),i.push({s:-1,f:25001});var f=i[0],c=i[1],l=0,p=1,v=2;for(i[0]={s:-1,f:f.f+c.f,l:f,r:c};p!=s-1;)f=i[i[l].f<i[v].f?l++:v++],c=i[l!=p&&i[l].f<i[v].f?l++:v++],i[p++]={s:-1,f:f.f+c.f,l:f,r:c};var d=a[0].s;for(o=1;o<s;++o)a[o].s>d&&(d=a[o].s);var g=new r(d+1),y=E(i[p-1],g,0);if(y>e){o=0;var m=0,b=y-e,w=1<<b;for(a.sort(function(t,n){return g[n.s]-g[t.s]||t.f-n.f});o<s;++o){var x=a[o].s;if(!(g[x]>e))break;m+=w-(1<<y-g[x]),g[x]=e}for(m>>=b;m>0;){var z=a[o].s;g[z]<e?m-=1<<e-g[z]++-1:++o}for(;o>=0&&m;--o){var k=a[o].s;g[k]==e&&(--g[k],++m)}y=e}return{t:new n(g),l:y}},E=function(t,n,r){return-1==t.s?Math.max(E(t.l,n,r+1),E(t.r,n,r+1)):n[t.s]=r},Z=function(t){for(var n=t.length;n&&!t[--n];);for(var e=new r(++n),i=0,o=t[0],s=1,a=function(t){e[i++]=t},u=1;u<=n;++u)if(t[u]==o&&u!=n)++s;else{if(!o&&s>2){for(;s>138;s-=138)a(32754);s>2&&(a(s>10?s-11<<5|28690:s-3<<5|12305),s=0)}else if(s>3){for(a(o),--s;s>6;s-=6)a(8304);s>2&&(a(s-3<<5|8208),s=0)}for(;s--;)a(o);s=1,o=t[u]}return{c:e.subarray(0,i),n:n}},j=function(t,n){for(var r=0,e=0;e<n.length;++e)r+=t[e]*n[e];return r},G=function(t,n,r){var e=r.length,i=D(n+2);t[i]=e,t[i+1]=e>>8,t[i+2]=255^t[i],t[i+3]=255^t[i+1];for(var o=0;o<e;++o)t[i+o+4]=r[o];return 8*(i+4+e)},$=function(t,n,e,a,u,h,f,c,l,p,v){O(n,v++,e),++u[256];for(var d=q(u,15),g=d.t,x=d.l,k=q(h,15),M=k.t,S=k.l,A=Z(g),D=A.c,C=A.n,T=Z(M),I=T.c,U=T.n,E=new r(19),$=0;$<D.length;++$)++E[31&D[$]];for($=0;$<I.length;++$)++E[31&I[$]];for(var L=q(E,7),B=L.t,H=L.l,N=19;N>4&&!B[s[N-1]];--N);var P,V,Y,J,K=p+5<<3,Q=j(u,m)+j(h,b)+f,R=j(u,g)+j(h,M)+f+14+3*N+j(E,B)+2*E[16]+3*E[17]+7*E[18];if(l>=0&&K<=Q&&K<=R)return G(n,v,t.subarray(l,l+p));if(O(n,v,1+(R<Q)),v+=2,R<Q){P=y(g,x,0),V=g,Y=y(M,S,0),J=M;var W=y(B,H,0);for(O(n,v,C-257),O(n,v+5,U-1),O(n,v+10,N-4),v+=14,$=0;$<N;++$)O(n,v+3*$,B[s[$]]);v+=3*N;for(var X=[D,I],_=0;_<2;++_){var tt=X[_];for($=0;$<tt.length;++$)O(n,v,W[rt=31&tt[$]]),v+=B[rt],rt>15&&(O(n,v,tt[$]>>5&127),v+=tt[$]>>12)}}else P=w,V=m,Y=z,J=b;for($=0;$<c;++$){var nt=a[$];if(nt>255){var rt;F(n,v,P[257+(rt=nt>>18&31)]),v+=V[rt+257],rt>7&&(O(n,v,nt>>23&31),v+=i[rt]);var et=31&nt;F(n,v,Y[et]),v+=J[et],et>3&&(F(n,v,nt>>5&8191),v+=o[et])}else F(n,v,P[nt]),v+=V[nt]}return F(n,v,P[256]),v+V[256]},L=new e([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),B=new n(0),H=function(t,s,a,u,h,c){var l=null==c.z?t.length:c.z,v=new n(u+l+5*(1+Math.ceil(l/7e3))+h),d=v.subarray(u,v.length-h),g=c.l,y=7&(c.r||0),m=c.w||0;if(s){y&&(d[0]=c.r>>3);for(var b=L[s-1],w=b>>13,x=8191&b,z=(1<<a)-1,k=c.p||new r(32768),M=c.h||new r(z+1),S=Math.ceil(a/3),A=2*S,T=function(n){return(t[n]^t[n+1]<<S^t[n+2]<<A)&z},I=new e(25e3),U=new r(288),O=new r(32),F=0,q=0,E=c.i||0,Z=0,j=m;E+2<l;++E){var B=T(E),H=32767&E,N=M[B];if(k[H]=N,M[B]=H,m<=E){var P=l-E;if((F>7e3||Z>24576)&&(P>423||!g)){y=$(t,d,0,I,U,O,q,Z,j,E-j,y),Z=F=q=0,j=E;for(var V=0;V<286;++V)U[V]=0;for(V=0;V<30;++V)O[V]=0}var Y=2,J=0,K=x,Q=H-N&32767;if(P>2&&B==T(E-Q))for(var R=Math.min(w,P)-1,W=Math.min(32767,E),X=Math.min(258,P);Q<=W&&--K&&H!=N;){if(t[E+Y]==t[E+Y-Q]){for(var _=0;_<X&&t[E+_]==t[E+_-Q];++_);if(_>Y){if(Y=_,J=Q,_>R)break;var tt=Math.min(Q,_-2),nt=0;for(V=0;V<tt;++V){var rt=E-Q+V&32767,et=rt-k[rt]&32767;et>nt&&(nt=et,N=rt)}}}Q+=(H=N)-(N=k[H])&32767}if(J){I[Z++]=268435456|f[Y]<<18|p[J];var it=31&f[Y],ot=31&p[J];q+=i[it]+o[ot],++U[257+it],++O[ot],m=E+Y,++F}else I[Z++]=t[E],++U[t[E]]}}for(E=Math.max(E,m);E<l;++E)I[Z++]=t[E],++U[t[E]];y=$(t,d,g,I,U,O,q,Z,j,E-j,y),g||(c.r=7&y|d[y/8|0]<<3,y-=7,c.h=M,c.p=k,c.i=E)}else{var st=Math.max(l,m+g);for(E=m;E<st;E+=65535){var at=E+65535;at>=l&&(d[y/8|0]=g,at=l),y=G(d,y+1,t.subarray(E,at))}c.i=l}return C(v,0,u+D(y)+h)},N=function(){for(var t=new Int32Array(256),n=0;n<256;++n){for(var r=n,e=9;--e;)r=(1&r&&-306674912)^r>>>1;t[n]=r}return t}(),P=function(){var t=-1;return{p:function(n){for(var r=t,e=0;e<n.length;++e)r=N[255&r^n[e]]^r>>>8;t=r},d:function(){return~t}}},V=function(){var t=1,n=0;return{p:function(r){for(var e=t,i=n,o=0|r.length,s=0;s!=o;){for(var a=Math.min(s+2655,o);s<a;++s)i+=e+=r[s];e=(65535&e)+15*(e>>16),i=(65535&i)+15*(i>>16)}t=e,n=i},d:function(){return(255&(t%=65521))<<24|(65280&t)<<8|(255&(n%=65521))<<8|n>>8}}},Y=function(t,r,e,i,o){if(!o&&(o={l:1},r.dictionary)){var s=r.dictionary.subarray(-32768),a=new n(s.length+t.length);a.set(s),a.set(t,s.length),t=a,o.w=s.length}return H(t,null==r.level?6:r.level,null==r.mem?o.l?Math.ceil(1.5*Math.max(8,Math.min(13,Math.log(t.length)))):20:12+r.mem,e,i,o)},J=function(t,n){var r={};for(var e in t)r[e]=t[e];for(var e in n)r[e]=n[e];return r},K=function(t,n,r){for(var e=t(),i=""+t,o=i.slice(i.indexOf("[")+1,i.lastIndexOf("]")).replace(/\s+/g,"").split(","),s=0;s<e.length;++s){var a=e[s],u=o[s];if("function"==typeof a){n+=";"+u+"=";var h=""+a;if(a.prototype)if(-1!=h.indexOf("[native code]")){var f=h.indexOf(" ",8)+1;n+=h.slice(f,h.indexOf("(",f))}else for(var c in n+=h,a.prototype)n+=";"+u+".prototype."+c+"="+a.prototype[c];else n+=h}else r[u]=a}return n},Q=[],R=function(n,r,e,i,o){if(!Q[i]){for(var s="",a={},u=0;u<n.length;++u)s=K(n[u],s,a);Q[i]={c:s,e:a}}var h=J({},Q[i].e);return(0,t.default)(Q[i].c+";$x$="+e+";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];"+r+"}",i,h,o)},W=function(){return[n,r,e,i,o,s,h,l,x,k,v,T,y,M,S,A,D,C,I,U,At,et,it]},X=function(){return[n,r,e,i,o,s,f,p,w,m,z,b,v,L,B,y,O,F,q,E,Z,j,G,$,D,C,H,Y,zt,et]},_=function(){return[lt,dt,ft,P,N]},tt=function(){return[pt,vt]},nt=function(){return[gt,ft,V]},rt=function(){return[yt]},et=function(t){return postMessage(t,[t.buffer])},it=function(t){return t&&{out:t.size&&new n(t.size),dictionary:t.dictionary}},ot=function(t,n,r,e,i,o){var s=R(r,"onmessage=$x$",e,i,function(t,n){s.terminate(),o(t,n)});return s.postMessage([t,n],n.consume?[t.buffer]:[]),function(){s.terminate()}},st=function(t,n,r,e,i,o,s){var a=0,u=R(t,"var s;onmessage=function(e){var m=e.data;Array.isArray(m)?m[0]?(s.push(m[0],m[1]),postMessage([m[0].length])):s.flush(m[1]):(s=$x$(m)).ondata=function(d,f){postMessage([d,f],[d.buffer])}}",e,i,function(t,r){n.ondata||I(5),t?(u.terminate(),n.ondata(t,null,null)):Array.isArray(r)?1==r.length?(n.queuedSize-=r[0],n.ondrain&&n.ondrain(r[0]),3!=a||n.queuedSize||u.terminate()):(r[1]&&(a|=2),n.ondata(t,r[0],r[1])):s(r)});u.postMessage(r),n.queuedSize=0,n.push=function(t,r){n.ondata||I(5),a&&n.ondata(I(4,0,1),null,null),n.queuedSize+=t.length,r&&(a|=1),u.postMessage([t,r],"[object ArrayBuffer]"==Object.prototype.toString.call(t.buffer)?[t.buffer]:[])},n.terminate=function(){u.terminate()},o&&(n.flush=function(t){u.postMessage([0,t])})},at=function(t,n){return t[n]|t[n+1]<<8},ut=function(t,n){return(t[n]|t[n+1]<<8|t[n+2]<<16|t[n+3]<<24)>>>0},ht=function(t,n){return ut(t,n)+4294967296*ut(t,n+4)},ft=function(t,n,r){for(;r;++n)t[n]=r,r>>>=8},ct=function(t,n,r){for(;r;++n)r-=t[n]=r%256,r/=256},lt=function(t,n){var r=n.filename;if(t[0]=31,t[1]=139,t[2]=8,t[8]=n.level<2?4:9==n.level?2:0,t[9]=3,0!=n.mtime&&ft(t,4,Math.floor(new Date(n.mtime||Date.now())/1e3)),r){t[3]=8;for(var e=0;e<=r.length;++e)t[e+10]=r.charCodeAt(e)}},pt=function(t){31==t[0]&&139==t[1]&&8==t[2]||I(6,"invalid gzip data");var n=t[3],r=10;4&n&&(r+=2+(t[10]|t[11]<<8));for(var e=(n>>3&1)+(n>>4&1);e>0;e-=!t[r++]);return r+(2&n)},vt=function(t){var n=t.length;return(t[n-4]|t[n-3]<<8|t[n-2]<<16|t[n-1]<<24)>>>0},dt=function(t){return 10+(t.filename?t.filename.length+1:0)},gt=function(t,n){var r=n.level,e=0==r?0:r<6?1:9==r?3:2;if(t[0]=120,t[1]=e<<6|(n.dictionary&&32),t[1]|=31-(t[0]<<8|t[1])%31,n.dictionary){var i=V();i.p(n.dictionary),ft(t,2,i.d())}},yt=function(t,n){return(8!=(15&t[0])||t[0]>>4>7||(t[0]<<8|t[1])%31)&&I(6,"invalid zlib data"),(t[1]>>5&1)==+!n&&I(6,"invalid zlib data: "+(32&t[1]?"need":"unexpected")+" dictionary"),2+(t[1]>>3&4)};function mt(t,n){return"function"==typeof t&&(n=t,t={}),this.ondata=n,t}var bt=function(){function t(t,r){if("function"==typeof t&&(r=t,t={}),this.ondata=r,this.o=t||{},this.s={l:0,z:0},this.b=new n(98304),this.o.dictionary){var e=this.o.dictionary.subarray(-32768);this.b.set(e),this.s.z=this.s.w=e.length}}return t.prototype.p=function(t,n){this.ondata(Y(t,this.o,0,0,this.s),n)},t.prototype.push=function(t,r){this.ondata||I(5),this.s.l&&I(4);var e=t.length+this.s.z;if(e>this.b.length){if(e>2*this.b.length-32768){var i=new n(-32768&e);i.set(this.b.subarray(0,this.s.z)),this.b=i}var o=this.b.length-this.s.z;this.b.set(t.subarray(0,o),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(o),32768),this.s.z=t.length-o+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=1&r,(this.s.z>this.s.w+8191||r)&&(this.p(this.b,r||!1),this.s.w=this.s.i,this.s.i-=2),r&&(this.s=this.o={l:1},this.b=B)},t.prototype.flush=function(t){if(this.ondata||I(5),this.s.l&&I(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var r=new n(6);r[0]=this.s.r>>3;var e=G(r,1+(7&this.s.r),B);this.s.r=0,this.ondata(r.subarray(0,e>>3),!1)}},t}();_e.Deflate=bt;var wt=function(){return function(t,n){st([X,function(){return[bt]}],this,mt.call(this,t,n),function(t){return new bt(t)},6,1)}}();function xt(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[X],function(t){return et(zt(t.data[0],t.data[1]))},0,r)}function zt(t,n){return Y(t,n||{},0,0)}_e.AsyncDeflate=wt;var kt=function(){function t(t,r){"function"==typeof t&&(r=t,t={}),this.ondata=r;var e=t&&t.dictionary&&t.dictionary.subarray(-32768);this.s={i:0,b:e?e.length:0},this.o=new n(32768),this.p=new n(0),e&&this.o.set(e)}return t.prototype.e=function(t){if(this.ondata||I(5),this.d&&I(4),this.p.length){if(t.length){var r=new n(this.p.length+t.length);r.set(this.p),r.set(t,this.p.length),this.p=r}}else this.p=t},t.prototype.c=function(t){this.s.i=+(this.d=t||!1);var r=this.s.b,e=U(this.p,this.s,this.o);if(this.ondata(C(e,r,this.s.b),this.d),this.o=new n(e.buffer,e.byteOffset),this.s.b>262144){var i=this.o.subarray(this.s.b-32768,this.s.b);this.o.length>1048575&&(this.o=new n(524288)),this.o.set(i),this.s.b=32768}this.p=C(this.p,this.s.p/8|0),this.s.p&=7},t.prototype.push=function(t,n){this.e(t),this.c(n)},t}();_e.Inflate=kt;var Mt=function(){return function(t,n){st([W,function(){return[kt]}],this,mt.call(this,t,n),function(t){return new kt(t)},7,0)}}();function St(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[W],function(t){return et(At(t.data[0],it(t.data[1])))},1,r)}function At(t,n){return U(t,{i:2},n&&n.out,n&&n.dictionary)}_e.AsyncInflate=Mt;var Dt=function(){function t(t,n){this.c=P(),this.l=0,this.v=1,bt.call(this,t,n)}return t.prototype.push=function(t,n){this.c.p(t),this.l+=t.length,bt.prototype.push.call(this,t,n)},t.prototype.p=function(t,n){var r=Y(t,this.o,this.v&&dt(this.o),n&&8,this.s);this.v&&(lt(r,this.o),this.v=0),n&&(ft(r,r.length-8,this.c.d()),ft(r,r.length-4,this.l)),this.ondata(r,n)},t.prototype.flush=function(t){bt.prototype.flush.call(this,t)},t}();_e.Gzip=Dt,_e.Compress=Dt;var Ct=function(){return function(t,n){st([X,_,function(){return[bt,Dt]}],this,mt.call(this,t,n),function(t){return new Dt(t)},8,1)}}();function Tt(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[X,_,function(){return[It]}],function(t){return et(It(t.data[0],t.data[1]))},2,r)}function It(t,n){n||(n={});var r=P(),e=t.length;r.p(t);var i=Y(t,n,dt(n),8),o=i.length;return lt(i,n),ft(i,o-8,r.d()),ft(i,o-4,e),i}_e.AsyncGzip=Ct,_e.AsyncCompress=Ct;var Ut=function(){function t(t,n){this.v=1,this.r=0,kt.call(this,t,n)}return t.prototype.push=function(t,r){for(;;){if(kt.prototype.e.call(this,t),this.r+=t.length,this.v){var e=this.p.subarray(this.v-1),i=e.length>3?pt(e):4;if(i>e.length){if(!r)return}else this.v>1&&this.onmember&&this.onmember(this.r-e.length);this.p=e.subarray(i),this.v=0}if(kt.prototype.c.call(this,0),!this.s.f||this.s.l)break;this.v=D(this.s.p)+9,this.s={i:0},this.o=new n(0),t=new n(0)}r&&kt.prototype.c.call(this,r)},t}();_e.Gunzip=Ut;var Ot=function(){return function(t,n){var r=this;st([W,tt,function(){return[kt,Ut]}],this,mt.call(this,t,n),function(t){var n=new Ut(t);return n.onmember=function(t){return postMessage(t)},n},9,0,function(t){return r.onmember&&r.onmember(t)})}}();function Ft(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[W,tt,function(){return[qt]}],function(t){return et(qt(t.data[0],t.data[1]))},3,r)}function qt(t,r){var e=pt(t),i=t.length-e-8,o=vt(t);return(i<0||o>1032*i)&&I(6,"invalid gzip data"),U(t.subarray(e,-8),{i:2},r&&r.out||new n(o),r&&r.dictionary)}_e.AsyncGunzip=Ot;var Et=function(){function t(t,n){this.c=V(),this.v=1,bt.call(this,t,n)}return t.prototype.push=function(t,n){this.c.p(t),bt.prototype.push.call(this,t,n)},t.prototype.p=function(t,n){var r=Y(t,this.o,this.v&&(this.o.dictionary?6:2),n&&4,this.s);this.v&&(gt(r,this.o),this.v=0),n&&ft(r,r.length-4,this.c.d()),this.ondata(r,n)},t.prototype.flush=function(t){bt.prototype.flush.call(this,t)},t}();_e.Zlib=Et;var Zt=function(){return function(t,n){st([X,nt,function(){return[bt,Et]}],this,mt.call(this,t,n),function(t){return new Et(t)},10,1)}}();function jt(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[X,nt,function(){return[Gt]}],function(t){return et(Gt(t.data[0],t.data[1]))},4,r)}function Gt(t,n){n||(n={});var r=V();r.p(t);var e=Y(t,n,n.dictionary?6:2,4);return gt(e,n),ft(e,e.length-4,r.d()),e}_e.AsyncZlib=Zt;var $t=function(){function t(t,n){kt.call(this,t,n),this.v=t&&t.dictionary?2:1}return t.prototype.push=function(t,n){if(kt.prototype.e.call(this,t),this.v){if(this.p.length<6&&!n)return;this.p=this.p.subarray(yt(this.p,this.v-1)),this.v=0}n&&(this.p.length<4&&I(6,"invalid zlib data"),this.p=this.p.subarray(0,-4)),kt.prototype.c.call(this,n)},t}();_e.Unzlib=$t;var Lt=function(){return function(t,n){st([W,rt,function(){return[kt,$t]}],this,mt.call(this,t,n),function(t){return new $t(t)},11,0)}}();function Bt(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),ot(t,n,[W,rt,function(){return[Ht]}],function(t){return et(Ht(t.data[0],it(t.data[1])))},5,r)}function Ht(t,n){return U(t.subarray(yt(t,n&&n.dictionary),-4),{i:2},n&&n.out,n&&n.dictionary)}_e.AsyncUnzlib=Lt;var Nt=function(){function t(t,n){this.o=mt.call(this,t,n)||{},this.G=Ut,this.I=kt,this.Z=$t}return t.prototype.i=function(){var t=this;this.s.ondata=function(n,r){t.ondata(n,r)}},t.prototype.push=function(t,r){if(this.ondata||I(5),this.s)this.s.push(t,r);else{if(this.p&&this.p.length){var e=new n(this.p.length+t.length);e.set(this.p),e.set(t,this.p.length),this.p=e}else this.p=t;(this.p.length>2||r)&&(this.s=31==this.p[0]&&139==this.p[1]&&8==this.p[2]?new this.G(this.o):8!=(15&this.p[0])||this.p[0]>>4>7||(this.p[0]<<8|this.p[1])%31?new this.I(this.o):new this.Z(this.o),this.i(),this.s.push(this.p,r),this.p=null)}},t}();_e.Decompress=Nt;var Pt=function(){function t(t,n){Nt.call(this,t,n),this.queuedSize=0,this.G=Ot,this.I=Mt,this.Z=Lt}return t.prototype.i=function(){var t=this;this.s.ondata=function(n,r,e){t.ondata(n,r,e)},this.s.ondrain=function(n){t.queuedSize-=n,t.ondrain&&t.ondrain(n)}},t.prototype.push=function(t,n){this.queuedSize+=t.length,Nt.prototype.push.call(this,t,n)},t}();function Vt(t,n,r){return r||(r=n,n={}),"function"!=typeof r&&I(7),31==t[0]&&139==t[1]&&8==t[2]?Ft(t,n,r):8!=(15&t[0])||t[0]>>4>7||(t[0]<<8|t[1])%31?St(t,n,r):Bt(t,n,r)}function Yt(t,n){return 31==t[0]&&139==t[1]&&8==t[2]?qt(t,n):8!=(15&t[0])||t[0]>>4>7||(t[0]<<8|t[1])%31?At(t,n):Ht(t,n)}_e.AsyncDecompress=Pt;var Jt=function(t,r,e,i){for(var o in t){var s=t[o],a=r+o,u=i;Array.isArray(s)&&(u=J(i,s[1]),s=s[0]),ArrayBuffer.isView(s)?e[a]=[s,u]:(e[a+="/"]=[new n(0),u],Jt(s,a,e,i))}},Kt="undefined"!=typeof TextEncoder&&new TextEncoder,Qt="undefined"!=typeof TextDecoder&&new TextDecoder,Rt=0;try{Qt.decode(B,{stream:!0}),Rt=1}catch(t){}var Wt=function(t){for(var n="",r=0;;){var e=t[r++],i=(e>127)+(e>223)+(e>239);if(r+i>t.length)return{s:n,r:C(t,r-1)};i?3==i?(e=((15&e)<<18|(63&t[r++])<<12|(63&t[r++])<<6|63&t[r++])-65536,n+=String.fromCharCode(55296|e>>10,56320|1023&e)):n+=String.fromCharCode(1&i?(31&e)<<6|63&t[r++]:(15&e)<<12|(63&t[r++])<<6|63&t[r++]):n+=String.fromCharCode(e)}},Xt=function(){function t(t){this.ondata=t,Rt?this.t=new TextDecoder:this.p=B}return t.prototype.push=function(t,r){if(this.ondata||I(5),r=!!r,this.t)return this.ondata(this.t.decode(t,{stream:!0}),r),void(r&&(this.t.decode().length&&I(8),this.t=null));this.p||I(4);var e=new n(this.p.length+t.length);e.set(this.p),e.set(t,this.p.length);var i=Wt(e),o=i.s,s=i.r;r?(s.length&&I(8),this.p=null):this.p=s,this.ondata(o,r)},t}();_e.DecodeUTF8=Xt;var _t=function(){function t(t){this.ondata=t,this.p=""}return t.prototype.push=function(t,n){if(this.ondata||I(5),this.d&&I(4),(t=this.p+t)&&!n){var r=t.length-(55296==(64512&t.charCodeAt(t.length-1)));this.p=t.slice(r),t=t.slice(0,r)}this.ondata(tn(t),this.d=n||!1)},t}();function tn(t,r){if(r){for(var e=new n(t.length),i=0;i<t.length;++i)e[i]=t.charCodeAt(i);return e}if(Kt)return Kt.encode(t);var o=t.length,s=new n(t.length+(t.length>>1)),a=0,u=function(t){s[a++]=t};for(i=0;i<o;++i){if(a+5>s.length){var h=new n(a+8+(o-i<<1));h.set(s),s=h}var f=t.charCodeAt(i);f<128||r?u(f):f<2048?(u(192|f>>6),u(128|63&f)):f>55295&&f<57344?(u(240|(f=65536+((1023&f)<<10)|1023&t.charCodeAt(++i))>>18),u(128|f>>12&63),u(128|f>>6&63),u(128|63&f)):(u(224|f>>12),u(128|f>>6&63),u(128|63&f))}return C(s,0,a)}function nn(t,n){if(n){for(var r="",e=0;e<t.length;e+=16384)r+=String.fromCharCode.apply(null,t.subarray(e,e+16384));return r}if(Qt)return Qt.decode(t);var i=Wt(t),o=i.s;return(r=i.r).length&&I(8),o}_e.EncodeUTF8=_t;var rn=function(t){return 1==t?3:t<6?2:9==t?1:0},en=function(t,n){return n+30+at(t,n+26)+at(t,n+28)},on=function(t,n,r){return n?nn(t):r?r(t):nn(t,!0)},sn=function(t){return new Date(1980+(t>>25),(t>>21&15)-1,t>>16&31,t>>11&31,t>>5&63,(31&t)<<1)},an=function(t,n,r){var e=at(t,n+28),i=at(t,n+30),o=on(t.subarray(n+46,n+46+e),2048&at(t,n+8),r),s=n+46+e,a=un(t,s,i,ut(t,n+20),ut(t,n+24),ut(t,n+42)),u=a[0],h=a[1],f=a[2];return[at(t,n+10),sn(ut(t,n+12)),u,h,o,s+i+at(t,n+32),ut(t,n+38),f]},un=function(t,n,r,e,i,o){var s=4294967295==e,a=4294967295==i,u=4294967295==o,h=n+r;if(s+a+u)for(;n+4<h;n+=4+at(t,n+2))if(1==at(t,n))return[s?ht(t,n+4+8*a):e,a?ht(t,n+4):i,u?ht(t,n+4+8*(a+s)):o,1];return[e,i,o,0]},hn=function(t){var n=0;if(t)for(var r in t)n+=t[r].length+4;return n>65535&&I(9),n},fn=function(t,n,r){return Math.max(t,n,r)>4294967295?r<0?20:28:0},cn=function(t,r,e,i,o,s,a,u){var h=i.length,f=u&&u.length,c=e.extra,l=e.size;c&&c[1]&&I(9),ft(t,r,a>=0?33639248:67324752),r+=4,a>=0&&(t[r++]=20,t[r++]=e.os),t[r]=20,r+=2,t[r++]=e.flag<<1|(s<0&&8),t[r++]=o&&8,t[r++]=e.compression,t[r++]=e.compression>>8;var p=new Date(null==e.mtime?Date.now():e.mtime),v=p.getFullYear()-1980;if((v<0||v>119)&&I(10),ft(t,r,v<<25|p.getMonth()+1<<21|p.getDate()<<16|p.getHours()<<11|p.getMinutes()<<5|p.getSeconds()>>1),r+=4,s>=0){var d=fn(l,s,a);if(d){var g=new n(d-4);c=J(c||{},{1:g}),ct(g,0,l),ct(g,8,s),a>=0&&(ct(g,16,a),a=4294967295),l=s=4294967295}ft(t,r,e.crc),ft(t,r+4,s),ft(t,r+8,l)}for(var y in ft(t,r+12,h),ft(t,r+14,hn(c)),r+=16,a>=0&&(ft(t,r,f),ft(t,r+6,e.attrs),ft(t,r+10,a),r+=14),t.set(i,r),r+=h,c){var m=c[y],b=m.length;ft(t,r,+y),ft(t,r+2,b),t.set(m,r+4),r+=4+b}return f&&(t.set(u,r),r+=f),r},ln=function(t,n){return t>65535||n>4294967295?98:22},pn=function(t,n,r,e,i,o){(e>65535||o>4294967295)&&(ft(t,n,101075792),t[n+4]=44,t[n+12]=t[n+14]=45,ct(t,n+24,e),ct(t,n+32,e),ct(t,n+40,i),ct(t,n+48,o),ft(t,n+56,117853008),ct(t,n+64,n+r),t[n+72]=1,e=65535,i=o=4294967295,n+=76),ft(t,n,101010256),ft(t,n+8,e),ft(t,n+10,e),ft(t,n+12,i),ft(t,n+16,o)},vn=function(){function t(t){this.filename=t,this.c=P(),this.size=0,this.compression=0}return t.prototype.process=function(t,n){this.ondata(null,t,n)},t.prototype.push=function(t,n){this.ondata||I(5),this.c.p(t),this.size+=t.length,n&&(this.crc=this.c.d()),this.process(t,n||!1)},t}();_e.ZipPassThrough=vn;var dn=function(){function t(t,n){var r=this;n||(n={}),vn.call(this,t),this.d=new bt(n,function(t,n){r.ondata(null,t,n)}),this.compression=8,this.flag=rn(n.level)}return t.prototype.process=function(t,n){try{this.d.push(t,n)}catch(t){this.ondata(t,null,null)}},t.prototype.push=function(t,n){vn.prototype.push.call(this,t,n)},t}();_e.ZipDeflate=dn;var gn=function(){function t(t,n){var r=this;n||(n={}),vn.call(this,t),this.d=new wt(n,function(t,n,e){r.ondata(t,n,e)}),this.compression=8,this.flag=rn(n.level),this.terminate=this.d.terminate}return t.prototype.process=function(t,n){this.d.push(t,n)},t.prototype.push=function(t,n){vn.prototype.push.call(this,t,n)},t}();_e.AsyncZipDeflate=gn;var yn=function(){function t(t){this.ondata=t,this.u=[],this.d=1}return t.prototype.add=function(t){var r=this;this.ondata||I(5);try{2&this.d&&I(4+8*(1&this.d));var e=tn(t.filename),i=e.length,o=t.comment,s=o&&tn(o),a=s?s.length:0,u=i!=t.filename.length||s&&o.length!=a,h=i+hn(t.extra)+30;i>65535&&I(11),a>65535&&I(15);var f=new n(h);cn(f,0,t,e,u,-1,-1);var c=[f],l=function(){for(var t=0,n=c;t<n.length;t++)r.ondata(null,n[t],!1);c=[]},p=this.d;this.d=0;var v=this.u.length,d=J(t,{f:e,u:u,o:s,t:function(){t.terminate&&t.terminate()},r:function(){if(l(),p){var t=r.u[v+1];t?Mn(t.r):r.d=1}p=1}}),g=0;t.ondata=function(e,i,o){if(e)r.ondata(e,i,o),r.terminate();else if(g+=i.length,c.push(i),o){var s=Math.max(g,t.size)>4294967295,a=new n(s?24:16);ft(a,0,134695760),ft(a,4,t.crc),ct(a,8,g),ct(a,s?16:12,t.size),c.push(a),d.c=g,d.b=h+g+a.length,d.crc=t.crc,d.size=t.size,p&&d.r(),p=1}else p&&l()},this.u.push(d)}catch(t){this.ondata(t,null,null)}},t.prototype.end=function(){var t=this;2&this.d?this.ondata(I(4+8*(1&this.d),0,1),null,null):(this.d?this.e():this.u.push({r:function(){1&t.d&&(t.u.splice(-1,1),t.e())},t:function(){}}),this.d=3)},t.prototype.e=function(){for(var t=0,r=0,e=0,i=0,o=0,s=this.u;o<s.length;o++)e+=46+(f=s[o]).f.length+hn(f.extra)+fn(f.size,f.c,i)+(f.o?f.o.length:0),i+=f.b;for(var a=new n(e+ln(this.u.length,i)),u=0,h=this.u;u<h.length;u++){var f;t=cn(a,t,f=h[u],f.f,f.u,f.c,r,f.o),r+=f.b}pn(a,t,i,this.u.length,e,r),this.ondata(null,a,!0),this.d=2},t.prototype.terminate=function(){for(var t=0,n=this.u;t<n.length;t++)n[t].t();this.d=2},t}();function mn(t,r,e){e||(e=r,r={}),"function"!=typeof e&&I(7);var i=Object.create(null);Jt(t,"",i,r);var o=Object.keys(i),s=o.length,a=0,u=0,h=s,f=Array(s),c=[],l=function(){for(var t=0;t<c.length;++t)c[t]()},p=function(t,n){Mn(function(){e(t,n)})};Mn(function(){p=e});var v=function(){for(var t=new n(u+ln(h,a)),r=a,e=u-a,i=0;i<h;++i){var o=f[i];try{t.set(o.c,cn(t,o.o,o,o.f,o.u,o.c.length,-1)),a=cn(t,a,o,o.f,o.u,o.c.length,o.o,o.m)}catch(t){return p(t,null)}}pn(t,a,0,f.length,e,r),p(null,t)};s||v();for(var d,g=function(t){var n=o[t],r=i[n],e=r[0],g=r[1],y=P(),m=e.length;y.p(e);var b,w=tn(n),x=w.length,z=g.comment,k=z&&tn(z),M=k?k.length:0,S=0==g.level?0:8,A=function(r,e){if(r)t=h,l(),p(r,null);else{var i=e.length;f[t]=J(g,{size:m,crc:y.d(),c:e,f:w,m:k,u:x!=n.length||k&&z.length!=M,o:a,compression:S});var o=30+x+b+fn(m,i,-1)+i;u+=o+46+x+b+fn(m,i,a)+M,a+=o,--s||v()}};try{b=hn(g.extra),x>65535&&I(11),M>65535&&I(15),S?m<16e4?Mn(function(){try{A(null,zt(e,g))}catch(t){A(t,null)}}):c.push(xt(e,g,A)):A(null,e)}catch(t){A(t,null)}d=t},y=0;y<h;++y)g(y),y=d;return l}function bn(t,r){r||(r={});var e=Object.create(null),i=[];Jt(t,"",e,r);var o=0,s=0;for(var a in e){var u=e[a],h=u[0],f=u[1],c=0==f.level?0:8,l=(S=tn(a)).length,p=f.comment,v=p&&tn(p),d=v?v.length:0,g=hn(f.extra);l>65535&&I(11),d>65535&&I(15);var y=c?zt(h,f):h,m=y.length,b=P();b.p(h),i.push(J(f,{size:h.length,crc:b.d(),c:y,f:S,m:v,u:l!=a.length||v&&p.length!=d,o:o,compression:c}));var w=30+l+g+fn(h.length,m,-1)+m;s+=w+46+l+g+fn(h.length,m,o)+d,o+=w}for(var x=new n(s+ln(i.length,o)),z=o,k=s-o,M=0;M<i.length;++M){var S;x.set((S=i[M]).c,cn(x,S.o,S,S.f,S.u,S.c.length,-1)),o=cn(x,o,S,S.f,S.u,S.c.length,S.o,S.m)}return pn(x,o,0,i.length,k,z),x}_e.Zip=yn;var wn=function(){function t(){}return t.prototype.push=function(t,n){this.ondata(null,t,n)},t.compression=0,t}();_e.UnzipPassThrough=wn;var xn=function(){function t(){var t=this;this.i=new kt(function(n,r){t.ondata(null,n,r)})}return t.prototype.push=function(t,n){try{this.i.push(t,n)}catch(t){this.ondata(t,null,null)}},t.compression=8,t}();_e.UnzipInflate=xn;var zn=function(){function t(t,n){var r=this;n<32e4?this.i=new kt(function(t,n){r.ondata(null,t,n)}):(this.i=new Mt(function(t,n,e){r.ondata(t,n,e)}),this.terminate=this.i.terminate)}return t.prototype.push=function(t,n){this.i.terminate&&(t=C(t,0));try{this.i.push(t,n)}catch(t){this.ondata(t,null,null)}},t.compression=8,t}();_e.AsyncUnzipInflate=zn;var kn=function(){function t(t){this.onfile=t,this.k=[[]],this.o={0:wn},this.c=0,this.p=B}return t.prototype.push=function(t,r){var e=this;for(this.onfile||I(5),this.p||I(4);;)if(this.c>0){var i=Math.min(this.c,t.length),o=t.subarray(0,i);if(this.c-=i,this.d?this.d.push(o,!this.c):this.k[0].push(o),!(t=t.subarray(i)).length)break}else{var s=0,a=0,u=void 0,h=void 0;this.p.length?t.length?((h=new n(this.p.length+t.length)).set(this.p),h.set(t,this.p.length)):h=this.p:h=t;for(var f=h.length,c=this.c,l=c&&this.d,p=function(){var t=ut(h,a);if(67324752==t){s=1,u=a,v.d=null,v.c=0;var n=at(h,a+6),r=at(h,a+8),i=2048&n,o=8&n,l=at(h,a+26),p=at(h,a+28);if(f>a+30+l+p){var d=[];v.k[1]=v.k[0],v.k[0]=d,s=2;var g,y=sn(ut(h,a+10)),m=ut(h,a+18),b=ut(h,a+22),w=on(h.subarray(a+30,a+=30+l),i,v.filenameDecoder),x=un(h,a,p,m,b,0),z=x[0],k=x[1];o&&(z=-1-x[3]),a+=p,v.c=z;var M={name:w,compression:r,mtime:y,start:function(){if(M.ondata||I(5),z){var t=e.o[r];t||M.ondata(I(14,"unknown compression type "+r,1),null,null),(g=z<0?new t(w):new t(w,z,k)).ondata=function(t,n,r){M.ondata(t,n,r)};for(var n=0,i=d;n<i.length;n++)g.push(i[n],!1);e.k[0]==d&&e.c?e.d=g:g.push(B,!0)}else M.ondata(null,B,!0)},terminate:function(){g&&g.terminate&&g.terminate()}};z>=0&&(M.size=z,M.originalSize=k),v.onfile(M)}return"break"}if(c){if(134695760==t)return u=a+=12+(-2==c&&8),s=3,v.c=0,"break";if(33639248==t)return u=a,s=3,v.c=0,"break"}},v=this;a<f-4&&"break"!==p();++a);if(this.p=B,c<0){var d=h.subarray(0,s?u-12-(-2==c&&8)-(134695760==ut(h,u-16)&&4):a);l?l.push(d,!!s):this.k[+(2==s)].push(d)}if(t=h.subarray(a),s<2){this.p=t;break}}r&&(this.c&&I(13),this.p=null)},t.prototype.register=function(t){this.o[t.compression]=t},t}();_e.Unzip=kn;var Mn="function"==typeof queueMicrotask?queueMicrotask:"function"==typeof setTimeout?setTimeout:function(t){t()};function Sn(t,r,e){e||(e=r,r={}),"function"!=typeof e&&I(7);var i=[],o=function(){for(var t=0;t<i.length;++t)i[t]()},s=Object.create(null),a=function(t,n){Mn(function(){e(t,n)})};Mn(function(){a=e});for(var u=t.length,h=u-22;101010256!=ut(t,h);--h)if(h<0||u-h>65558)return a(I(13,0,1),null),o;var f=at(t,h+8),c=ut(t,h+16);if(117853008==ut(t,h-20)){var l=ht(t,h-12);101075792==ut(t,l)&&(f=ut(t,l+32),c=ht(t,l+48))}if(f)for(var p,v=f,d=r&&r.filter,g=r&&r.filenameDecoder,y=function(r){var e,h=function(t,n){t?(r=v,o(),a(t,null)):(n&&(s[e]=n),--f||a(null,s))};try{var l=an(t,c,g),y=l[0],m=l[1],b=l[2],w=l[3],x=l[4],z=l[5],k=l[6],M=en(t,l[7]);e=x,((c=z)>u||M+b>u||8==y&&w>1032*b)&&I(13),!d||d({name:e,compression:y,mtime:m,attrs:k,size:b,originalSize:w})?y?8==y?w<524288||b>.8*w?Mn(function(){try{h(null,At(t.subarray(M,M+b),{out:new n(w)}))}catch(t){h(t,null)}}):i.push(St(C(t,M,M+b),{size:w,consume:!0},h)):I(14,"unknown compression type "+y):h(null,C(t,M,M+b)):h(null,null)}catch(t){h(t,null)}p=r},m=0;m<v;++m)y(m),m=p;else a(null,s);return o}function An(t,r){for(var e=Object.create(null),i=t.length,o=i-22;101010256!=ut(t,o);--o)(o<0||i-o>65558)&&I(13);var s=at(t,o+8),a=ut(t,o+16);if(117853008==ut(t,o-20)){var u=ht(t,o-12);101075792==ut(t,u)&&(s=ut(t,u+32),a=ht(t,u+48))}if(!s)return e;for(var h=r&&r.filter,f=r&&r.filenameDecoder,c=0;c<s;++c){var l=an(t,a,f),p=l[0],v=l[1],d=l[2],g=l[3],y=l[4],m=l[5],b=l[6],w=en(t,l[7]);((a=m)>i||w+d>i||8==p&&g>1032*d)&&I(13),h&&!h({name:y,compression:p,mtime:v,attrs:b,size:d,originalSize:g})||(p?8==p?e[y]=At(t.subarray(w,w+d),{out:new n(g)}):I(14,"unknown compression type "+p):e[y]=C(t,w,w+d))}return e}return _e});
;
const reportTemplate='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'
;
﻿function exportMenu(){
 const month=$('month').value
 const label=new Date(month+'-01T12:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
 const current=rows.filter(t=>t.date.startsWith(month))
 if(!rows.length)return alert('Belum ada transaksi untuk diekspor.')
 show('Ekspor laporan',`<p>Excel berisi grafik dan rincian seluruh transaksi pada periode pilihan, tanpa foto. Filter pencarian dan grup diabaikan.</p>
 <label>Periode Excel<select id=periodExcel><option value="month" ${current.length?'':'disabled'}>${label} · ${current.length} transaksi</option><option value="all">Seluruh riwayat · ${rows.length} transaksi</option></select></label>
 <button id=downloadExcel class=primary>Unduh Excel (.xlsx)</button>
 <button class="outlineBtn w-full mt-3" onclick="backup();$('modal').close()">Ekspor CSV seluruh riwayat</button>`)
 $('downloadExcel').onclick=()=>{
 const all=$('periodExcel').value==='all'
 const data=all?rows:current
 const period=all?'Seluruh riwayat   /   '+data.at(-1).date+' hingga '+data[0].date:label
 const file=makeReport(data,period)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([file],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 link.download=(location.protocol==='file:'?'Saku-Demo-':'Saku-')+(all?'Riwayat':month)+'.xlsx'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 $('modal').close()
 }
}
function rankGroups(data,type){
 const groups=new Map()
 let total=0
 for(const t of data){
 if(t.type!==type)continue
 const {category,amount}=t
 const g=groups.get(category)||{category,sum:0,count:0,min:amount,max:amount}
 g.count++;g.sum+=amount;total+=amount
 g.min=Math.min(g.min,amount);g.max=Math.max(g.max,amount)
 groups.set(category,g)
 }
 const table=Array.from(groups.values()).sort((a,b)=>b.sum-a.sum||a.category.localeCompare(b.category,'id'))
 .map(g=>[g.category,g.sum,g.sum/total,g.count,g.sum/g.count,g.min,g.max])
 return {total,table}
}
function makeReport(data,period){
 const {unzipSync,zipSync,strFromU8,strToU8}=fflate
 const files=unzipSync(Uint8Array.from(atob(reportTemplate),c=>c.charCodeAt(0)))
 function editFile(path,fn){
 const key='xl/'+path+'.xml'
 files[key]=strToU8(fn(strFromU8(files[key])))
 }
 const xml=v=>esc(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
 const caption=xml(period+'   /   '+data.length+' transaksi')
 const groups=['Masuk','Keluar'].map(type=>rankGroups(data,type))
 const totals=groups.map(g=>g.total)
 const amounts=[...totals,totals[0]-totals[1]]
 const summary={}
 groups.forEach(({table},i)=>{
 for(const r of [6,8]){
 const item=r===6?table[0]:table.at(-1)
 summary['LABEL'+r+i]=item?xml(item[0]+'   ·   Rp'+item[1].toLocaleString('id-ID')):'Belum ada transaksi'
 }
 })
 editFile('worksheets/sheet1',s=>s.replace('PERIODE',()=>caption)
 .replace(/(<c r="([AEI])5"[^>]*><v>)0/g,(_,start,col)=>start+amounts['AEI'.indexOf(col)])
 .replace(/LABEL[68][01]/g,k=>summary[k]))
 const details=data.map(t=>[Date.parse(t.date+'T00:00:00Z')/86400000+25569,t.name,t.category,t.method,t.type,t.type==='Masuk'?t.amount:0,t.type==='Keluar'?t.amount:0])
 const tables=[groups[0].table,groups[1].table,details]
 const last=table=>3+Math.max(1,table.length)
 editFile('workbook',s=>s.replace(/(localSheetId="([123])" hidden="1">[^<]+\$G\$)5/g,(_,pre,n)=>pre+last(tables[n-1])))
 tables.forEach((table,i)=>{
 editFile('worksheets/sheet'+(i+2),s=>{
 const styles=[4,5].map(r=>Array.from(s.matchAll(new RegExp('<c r="[A-G]'+r+'" s="(\\d+)"','g')),m=>m[1]))
 const lines=table.map((values,j)=>{
 const r=j+4
 const cells=values.map((v,k)=>{
 const tag='<c r="'+'ABCDEFG'[k]+r+'" s="'+styles[j%2][k]+'"'
 return typeof v==='number'?tag+'><v>'+v+'</v></c>':tag+' t="inlineStr"><is><t>'+xml(v)+'</t></is></c>'
 })
 return '<row r="'+r+'" ht="23" customHeight="1">'+cells.join('')+'</row>'
 })
 return s.replace('PERIODE',()=>caption).replace(/:([GB])5"/g,(_,col)=>':'+col+last(table)+'"')
 .replace(/<row r="4".*?<\/sheetData>/,()=>lines.join('')+'</sheetData>')
 })
 if(i===2)return
 const top=table.slice(0,8)
 editFile('charts/chart'+(i+1),s=>{
 let k=0
 return s.replace(/(\$[AB]\$)5</g,(_,col)=>col+last(top)+'<')
 .replace(/<c:ptCount .*?(?=<\/c:(?:str|num)Cache>)/g,()=>{
 const col=k++
 return '<c:ptCount val="'+top.length+'"/>'+top.map((row,j)=>'<c:pt idx="'+j+'"><c:v>'+xml(row[col])+'</c:v></c:pt>').join('')
 })
 })
 })
 return zipSync(files,{level:5})
}
