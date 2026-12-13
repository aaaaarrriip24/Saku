function exportMenu(){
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
