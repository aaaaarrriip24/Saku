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
