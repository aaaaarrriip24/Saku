const $=id=>document.getElementById(id), money=n=>masked?'••••••':'Rp'+n.toLocaleString('id-ID'),today=new Date().toLocaleDateString('sv-SE'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function transactionId(){return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
let db,rows=[],worker
let allMonths=false
try{allMonths=sessionStorage.getItem('saku-list-'+location.pathname)==='all'}catch{}
function setScope(all,notice=''){
 allMonths=all
 try{sessionStorage.setItem('saku-list-'+location.pathname,all?'all':'month')}catch{}
 $('search').value='';$('groupFilter').value='';$('saveNotice').textContent=notice
 render()
}
function monthName(m){
 return new Date(m+'-01T12:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
}
$('month').value=today.slice(0,7)
openLedger()
window.addEventListener('pageshow',e=>{if(e.persisted&&db)refresh()})
document.addEventListener('visibilitychange',()=>{if(db&&!document.hidden)refresh()})
