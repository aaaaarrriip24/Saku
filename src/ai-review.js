async function prepareReview(form,t){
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
