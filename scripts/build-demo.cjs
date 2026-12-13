const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const lib=p=>'node_modules/'+p
const pack=p=>fs.readFileSync(lib(p)).toString('base64')
const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>'
const sample=[
[1,'Gaji bulanan','Gaji',8500000],[2,'Sewa rumah','Hunian',-2100000],[4,'Belanja mingguan','Belanja',-425000],[6,'Kereta komuter','Transportasi',-150000],[8,'Internet rumah','Tagihan',-325000],[10,'Proyek desain','Freelance',1250000],[11,'Warung Padang','Makan',-38000],[12,'Kopi susu','Makan',-22000]]
const init=`
function seed(){
const m=$('month').value
return ${JSON.stringify(sample)}.map(([d,name,category,v])=>({id:transactionId(),date:m+'-'+String(d).padStart(2,'0'),name,category,method:d>10?'Tunai':'Non Tunai',type:v>0?'Masuk':'Keluar',amount:Math.abs(v)}))}
function resetDemo(){
if(!confirm('Hapus semua perubahan di demo dan pulihkan contoh bulan ini?'))return
$('month').value=today.slice(0,7); $('search').value=''
const tx=db.transaction(stores,'readwrite'),store=tx.objectStore('transactions')
tx.objectStore('receipts').clear();store.clear();seed().forEach(t=>store.put(t));tx.oncomplete=()=>refresh()}
`
const ocr=`
function offlineOCR(){
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const lang="self.fetch=async()=>new Response(Uint8Array.from(atob('${pack('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')}'),c=>c.charCodeAt(0)));"
const blob=(a,b)=>URL.createObjectURL(new Blob([lang,decode(a),'\\n;',decode(b)],{type:'text/javascript'}))
return Tesseract.createWorker('eng',1,{logger:scanProgress,workerBlobURL:false,cacheMethod:'none',workerPath:blob('${pack('tesseract.js-core/tesseract-core-lstm.wasm.js')}','${pack('tesseract.js/dist/worker.min.js')}')})}
`
const js=read('dist/app.js').replace("open('saku',","open('saku-demo-v01',").replace(/await Tesseract.createWorker.*$/m,'await offlineOCR()').replace("a.download='Saku-","a.download='Saku-Demo-")
let html=read('dist/index.html').split('<script')[0].replace('<link rel=stylesheet href=style.css>',()=>'<style>'+read('dist/style.css') +'</style>').replace('<main>','<main><div class=demo>Demo v0.1 · Data fiktif tersimpan terpisah. Gunakan bukti contoh saja.<button onclick="resetDemo()">Pulihkan contoh</button></div>').replace('Saku —','Saku Demo —')
for(const p of ['lucide/dist/umd/lucide.min.js','papaparse/papaparse.min.js','tesseract.js/dist/tesseract.min.js'])html+=script(read(lib(p)))
fs.writeFileSync('dist/Saku-Demo.html',html+script(init+js+ocr)+'</html>')



