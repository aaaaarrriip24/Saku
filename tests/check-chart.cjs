const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 for(const url of ['http://192.168.1.6:4173/',require('url').pathToFileURL(require('path').resolve('dist/Saku-Demo.html')).href]){
 const p=await b.newPage()
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,90))})
 await p.goto(url)
 await p.waitForSelector('.donut')
 for(const width of [1280,390]){
 await p.setViewportSize({width,height:900})
 await p.evaluate(()=>{
 rows=['Kecantikan','Makan','Apotek','Minimarket','Kafe'].map((category,i)=>({name:category,category,amount:[402600,76000,69500,61200,24000][i],date:today,type:'Keluar',method:'QRIS'}))
 render()
 })
 const result=await p.evaluate(()=>[getComputedStyle(document.querySelector('.donut')).backgroundImage,getComputedStyle(document.querySelector('.legend em')).backgroundColor])
 console.log(width,result,errors[0])
 assert.match(result[0],/conic-gradient/);assert.equal(result[1],'rgb(85, 73, 223)')
 await p.click('.legend button')
 assert.equal(await p.locator('.row').count(),1)
 }
 await p.close()
 }
 }finally{await b.close()}
})()
