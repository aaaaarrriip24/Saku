const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 await p.goto('http://192.168.1.6:4173/')
 await p.setInputFiles('#csv',[])
 const file=require('fs').readFileSync(require('path').join(process.env.USERPROFILE,'Downloads/test.jpeg')).toString('base64')
 await p.evaluate(async src=>{
 const img=new Image();img.src='data:image/jpeg;base64,'+src;await img.decode()
 const c=document.createElement('canvas'); c.width=2430;c.height=4320;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.93))
 
 window.testScan=()=>{const dt=new DataTransfer();dt.items.add(new File([blob],'large.jpg',{type:'image/jpeg'}));const e=document.querySelector('#photo');e.files=dt.files;e.dispatchEvent(new Event('change'))}
 },file)
 for(let i=0;i<2;i++){
 const start=Date.now()
 await p.evaluate(()=>testScan())
 await p.waitForSelector('#entry',{timeout:90000})
 console.log(Date.now()-start,await p.inputValue('[name=amount]'),await p.inputValue('[name=category]'))
 await p.evaluate(()=>document.querySelector('dialog').close())
 }
 }finally{await b.close()}
})()

