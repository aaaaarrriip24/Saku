const fs=require('fs')
process.chdir(require('path').resolve(__dirname,'..'))
fs.mkdirSync('dist',{recursive:true})
fs.mkdirSync('docs',{recursive:true})
fs.copyFileSync('src/index.html','dist/index.html')
const source=file=>fs.readFileSync(file,'utf8')
const template=fs.readFileSync('src/reports/report-template.xlsx').toString('base64')
fs.writeFileSync('dist/app.js',[source('database/browser.js'),...[
  "src/saku.js",
  "src/ocr/merchant.js",
  "src/dashboard.js",
  "src/transactions.js",
  "src/quick-entry.js",
  "src/ai-review.js",
  "src/ocr/parser.js",
  "src/ocr/preprocess.js",
  "src/ocr/scanner.js",
  "src/reports/csv.js"
].map(source),"const cordLabels="+source('src/ocr/cord-labels.json'),source('node_modules/fflate/umd/index.js'),"const reportTemplate='"+template+"'",source('src/reports/excel.js')].join('\n;\n'))
const font=fs.readFileSync('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2').toString('base64')
require('postcss')([require('tailwindcss')('./tailwind.config.cjs')]).process(fs.readFileSync('src/ui.css','utf8'),{from:'src/ui.css'}).then(result=>{
 fs.writeFileSync('dist/style.css',result.css.replace('FONT_DATA',font))
 require('./build-demo.cjs')
})

