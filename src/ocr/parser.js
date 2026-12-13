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
