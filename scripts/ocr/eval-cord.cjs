const fs=require('fs'),path=require('path')
const tmp=f=>path.join(require('os').tmpdir(),f)
const load=f=>JSON.parse(fs.readFileSync(tmp(f)))
const labels=require('../../src/ocr/cord-labels.json')
function run(file,rows,images){
 const src=fs.readFileSync(file,'utf8')
 const parse=Function('cordLabels','money',src.slice(src.indexOf('function amount('),src.indexOf('function storeQR('))+';return receiptAmount')(labels,String)
 let correct=0,wrong=0,blank=0,skip=0
 for(const [i,[text,target]] of rows.entries()){
 if(target.length!==1){skip++;continue}
 const n=target[0].words.filter(w=>!w.is_key).map(w=>w.text).join('').replace(/rp|idr|\s/gi,'').replace(/[.,]00$/,'')
 if(!/^(\d+|\d{1,3}([,.]\d{3})+)$/.test(n)){skip++;continue}
 const amount=Number(n.replace(/[.,]/g,''))
 const value=parse(images?images[i]:text).value
 if(value===amount)correct++
 else {
 if(!value)blank++;else wrong++
 if(process.argv.includes('details')&&rows.length===800&&i<55)console.log(text.split('\n').slice(-4).join(' | '),amount,value)
 }
 }
 console.log(file,rows.length,{correct,wrong,blank,skip})
}
for(const f of [tmp('saku-before.js'),'src/ocr/parser.js']){
 if(!fs.existsSync(f))continue
 for(const split of ['train','test'])run(f,load('cord-'+split+'-eval.json'))
 const photos=load('cord-ocr.json')
 run(f,load('cord-test-eval.json').slice(0,photos.length),photos)
}



