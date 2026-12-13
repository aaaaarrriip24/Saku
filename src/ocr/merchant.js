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
