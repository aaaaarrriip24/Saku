const http=require('http'),fs=require('fs')
process.chdir(__dirname)
const lan=process.argv.includes('--lan')
const host=lan?'192.168.1.6':'127.0.0.1'
http.createServer((req,res)=>{
 let path=req.url==='/'?'index.html':req.url.slice(1)
 const file=path.startsWith('node_modules/')?path:'dist/'+path
 if(req.headers.host!==host+':4173'||(lan&&!req.socket.remoteAddress.startsWith('192.168.1.')))return res.writeHead(404).end()
 if(req.url==='/api/draft')return require('./scripts/gemini.cjs').handleAI(req,res,lan)
 if(! /^(index\.html|app\.js|style\.css|node_modules\/(tesseract\.js\/dist|tesseract\.js-core|@tesseract\.js-data\/eng\/4\.0\.0_best_int|lucide\/dist\/umd|papaparse)\/[\w.-]+)$/.test(path)||path.includes('..')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end()
 res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',wasm:'application/wasm'})[path.split('.').pop()]||'application/octet-stream')
 res.setHeader('Content-Security-Policy',"default-src 'self'; font-src 'self' data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; img-src 'self' blob: data:; connect-src 'self' blob: data:; frame-ancestors 'none'")
 fs.createReadStream(file).pipe(res)
}).listen(4173,host)
