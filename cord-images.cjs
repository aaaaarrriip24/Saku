const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const tmp=f=>path.join(require('os').tmpdir(),f)
;(async()=>{
const b=await require('playwright').chromium.launch({channel:'msedge'})
try{
const p=await b.newPage()
await p.goto('http://192.168.1.6:4173/')
const out=[],retry=[]
for(const [offset,length] of [[0,8],[8,24]]){
const url='https://datasets-server.huggingface.co/rows?dataset=naver-clova-ix/cord-v2&config=default&split=test&offset='+offset+'&length='+length
const {rows}=JSON.parse(execFileSync('curl.exe',['-fsSL',url],{maxBuffer:8000000}))
for(const row of rows){
const img=execFileSync('curl.exe',['-fsSL','--retry','2',row.row.image.src],{maxBuffer:16000000})
const [raw,second]=await p.evaluate(async b64=>{
 const o=await engine(),file=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))])
 const input=await scanCopy(file)
 const raw=(await o.recognize(input)).data.text
 return [raw,(await refineReceipt(o,input,raw)).split('\n--- Foto utuh ---\n')[0]]
},img.toString('base64'))
out.push(raw);retry.push(second)
}
}
fs.writeFileSync(tmp('cord-ocr.json'),JSON.stringify(out))
fs.writeFileSync(tmp('cord-retry.json'),JSON.stringify(retry))
}finally{await b.close()}
})()
