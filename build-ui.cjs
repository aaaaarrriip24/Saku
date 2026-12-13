const fs=require('fs')
const source=file=>fs.readFileSync(file,'utf8')
const template=fs.readFileSync('report-template.xlsx').toString('base64')
fs.writeFileSync('app.js',[source('database/browser.js'),source('saku.js'),"const cordLabels="+source('cord-labels.json'),source('node_modules/fflate/umd/index.js'),"const reportTemplate='"+template+"'",source('excel.js')].join('\n;\n'))
const font=fs.readFileSync('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2').toString('base64')
require('postcss')([require('tailwindcss')('./tailwind.config.cjs')]).process(fs.readFileSync('ui.css','utf8'),{from:'ui.css'}).then(result=>{
 fs.writeFileSync('style.css',result.css.replace('FONT_DATA',font))
 require('./build-demo.cjs')
})

