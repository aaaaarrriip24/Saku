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
