/* Inti: data estimasi (DB), simpan/muat localStorage, pembantu tanggal */
var DB={rows:[],harga:{}};
function ic(n){return '<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>'}
function ld(){try{var x=JSON.parse(localStorage.getItem("estdb")||"null");if(x)DB=x}catch(e){}
  try{(DB.rows||[]).forEach(function(r){(r.items||[]).forEach(function(it){if(it.kp==="Inden")it.kp="Pending"})})}catch(e){}}
function sv(){try{localStorage.setItem("estdb",JSON.stringify(DB))}catch(e){}try{fuBadge()}catch(e){}}
ld();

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
