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
