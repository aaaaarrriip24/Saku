async function readSmallDate(ocr,input,first){
 if(!/tanggal\s*:/i.test(first)||!parseDate(first))return ''
 const img=await createImageBitmap(input)
 try{
 const {width:w,height:h}=img
 if(w>600||h>1600)return ''
 const canvas=document.createElement('canvas')
 canvas.width=w*3;canvas.height=h*.36*3
 const ctx=canvas.getContext('2d')
 ctx.drawImage(img,0,0,w*3,h*3)
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
 const data=pixels.data
 for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=data[i+1]<160?0:255
 ctx.putImageData(pixels,0,0)
 const retry=(await ocr.recognize(canvas,{tessedit_pageseg_mode:'6'})).data.text
 return parseDate(retry.split('\n').find(l=>/tanggal\s*:/i.test(l))||'')
 }finally{img.close()}
}
async function refineReceipt(ocr,input,first){
 // Avoid a second OCR pass on clear receipts and banking screenshots.
 if(!window.createImageBitmap||transferDetails(first,false))return first
 const narrow=/total belanja|belut suraba|cdonal|nasional food/i.test(first)
 const shadows=!narrow&&!receiptAmount(first).value&&/sales receipt|changes?\b|total paid|cashier|harga sudah|family\s*mart/i.test(first)
 if(!narrow&&!shadows&&
 (receiptAmount(first).value||!/(?:npwp|cashless|non tun|net sales|pajak|qty item)/i.test(first)))return first
 const img=await createImageBitmap(input)
 try{
 const {width:w,height:h}=img
 if(h<=w)return first
 const c=document.createElement('canvas'),zoom=Math.min(2,2600/h)
 c.width=w*(shadows ? .65 : .61)*zoom;c.height=h*zoom
 const ctx=c.getContext('2d')
 if(shadows&&'filter' in ctx){
 // Estimate local paper brightness so creases do not become dark text.
 ctx.drawImage(img,-w*.175*zoom,0,w*zoom,h*zoom)
 const pixels=ctx.getImageData(0,0,c.width,c.height)
 ctx.filter='blur(14px)'
 ctx.drawImage(c,0,0)
 const bg=ctx.getImageData(0,0,c.width,c.height).data
 const data=pixels.data
 for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=255+4*(data[i+1]-bg[i+1])
 ctx.putImageData(pixels,0,0)
 }else{
 ctx.filter='grayscale(1) contrast(180%)'
 ctx.drawImage(img,w*.195,0,w*.61,h,0,0,c.width,c.height)
 }
 const second=(await ocr.recognize(c,{tessedit_pageseg_mode:'6'})).data.text
 if(!second.trim())return first
 const a=receiptAmount(first),b=receiptAmount(second)
 if(a.value&&(!b.value||a.value!==b.value))return first
 return second+'\n--- Foto utuh ---\n'+first
 }finally{img.close()}
}
