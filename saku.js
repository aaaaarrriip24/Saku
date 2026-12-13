const $=id=>document.getElementById(id), money=n=>masked?'••••••':'Rp'+n.toLocaleString('id-ID'),today=new Date().toLocaleDateString('sv-SE'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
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
 const filtered=scope.filter(t=>(!$('groupFilter').value||t.category===$('groupFilter').value)&&[t.name,t.category,t.method,t.type,t.date].join(' ').toLowerCase().includes($('search').value.toLowerCase()))
 $('visibleCount').textContent=filtered.length+' dari '+rows.length+' transaksi di browser ini'
 $('count').textContent=filtered.length
 $('list').innerHTML=groupList(filtered,transactionRow)||`<div class=empty><i data-lucide=receipt-text></i><b>${scope.length?'Transaksi tidak ditemukan':(allMonths?'Belum ada transaksi':'Belum ada transaksi bulan ini')}</b><p>${scope.length?'Coba kata kunci lain.':'Catat uang tunai, unggah foto struk atau bukti transfer, atau impor CSV rekening.'}</p></div>`
 breakdown(all);lucide.createIcons()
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
 show(t.id?'Edit transaksi':t.photo?'Periksa bukti':'Catat transaksi',`<form id=entry>
 ${t.photo?'<div class=proof><p>Periksa nominal, tanggal dan arah transaksi. Foto disimpan bersama catatan.</p><img id=preview><details><summary>Teks hasil pindai</summary>'+esc(raw||t.raw||'Tidak terbaca')+'</details></div>':''}
 <label>Jenis<select required name=type><option>Keluar</option><option>Masuk</option><option disabled value="">Pilih arah transaksi</option></select></label>
 <label>Nominal (Rp)<input required name=amount type=text inputmode=numeric autocomplete=off placeholder="50.000"></label>
 <label>Keterangan / nama toko<input required name=name maxlength=150 placeholder="Contoh: Makan siang"></label>
 <label>Tanggal<input required type=date name=date></label>
 <label>Metode<select required name=method><option>Tunai</option><option>Non Tunai</option><option>QRIS</option><option hidden disabled value="">Pilih metode</option></select></label>
 <label>Grup (kategori)<input name=category list=cats placeholder=Lainnya></label><datalist id=cats>${[...new Set(['Kecantikan','Apotek','Minimarket','SPBU','Kafe','Makan','Transportasi','Belanja','Tagihan','Gaji','Hiburan','Kesehatan',...rows.map(t=>t.category)])].map(x=>'<option>'+x+'</option>').join('')}</datalist>
 <button class=primary>Simpan transaksi</button>${t.id?'<button type=button class=red id=del>Hapus transaksi</button>':''}</form>`)
 const f=$('entry')
 if(t.photo){const u=URL.createObjectURL(t.photo);$('preview').src=u;$('modal').addEventListener('close',()=>URL.revokeObjectURL(u),{once:true})}
 for(const [k,v] of Object.entries({date:m===today.slice(0,7)?today:m+'-01',...t}))if(f.elements.namedItem(k))f.elements.namedItem(k).value=v
 formatRupiahInput(f.elements.amount)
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











