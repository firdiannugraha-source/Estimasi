/* Inti: data estimasi (DB), simpan/muat localStorage, pembantu tanggal */
var DB={rows:[],harga:{}};
function ic(n){return '<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>'}
function ld(){try{var x=JSON.parse(localStorage.getItem("estdb")||"null");if(x)DB=x}catch(e){}
  try{(DB.rows||[]).forEach(function(r){(r.items||[]).forEach(function(it){if(it.kp==="Inden")it.kp="Pending"})})}catch(e){}}
function sv(){try{localStorage.setItem("estdb",JSON.stringify(DB))}catch(e){}try{fuBadge()}catch(e){}}
ld();

/* Alamat Apps Script. Semua permintaan memakai POST + sesi login (tidak ada token bersama lagi). */
var GS_URL="https://script.google.com/macros/s/AKfycbyK_UAfxtYtMhtSDgnG0-2qrsjOcrQZ0emfLaQEkA4_PgrXrnbfSCeX0tIbFmF0w3bFdw/exec";
var SES={u:"",r:"",s:"",e:0};   /* sesi dari server: user, peran (admin/sa/sp), token, kedaluwarsa */
function gsCall(body,ms){
  if(SES.s&&body.s===undefined)body.s=SES.s;
  return fetchT(GS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body)},ms)
    .then(function(r){return r.json()})
    .then(function(d){if(d&&d.error==="sesi"&&SES.s&&typeof sesExpired==="function")sesExpired();return d});
}

/* fetch dengan batas waktu (default 30 dtk) supaya sinkron tidak menggantung */
function fetchT(url,opt,ms){
  if(!window.AbortController)return fetch(url,opt);
  var c=new AbortController(),t=setTimeout(function(){c.abort()},ms||30000);
  opt=opt||{};opt.signal=c.signal;
  return fetch(url,opt).then(function(r){clearTimeout(t);return r},function(e){clearTimeout(t);throw e});
}
function errMsg(e){return e&&e.name==="AbortError"?"waktu habis, periksa koneksi":(e&&e.message?e.message:String(e))}

function pYMD(s){var p=String(s||"").split("-");return new Date(+p[0],+p[1]-1,+p[2])}
function tYMD(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function fuToday(){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())}
function fmtD(s){var p=String(s||"").split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:(s||"-")}
