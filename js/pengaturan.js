/* Menu Pengaturan lanjutan: WA, aturan Follow Up, tipe kendaraan, akun, status sistem */
/* ---- Pengaturan lanjutan: pesan WhatsApp, aturan Follow Up, tipe kendaraan, akun login, status sistem ---- */
var WA_DEF="Selamat siang Bapak/Ibu, kami dari Astrido Rejeki Daihatsu. Kami ingin menginformasikan berdasarkan hasil service kendaraan {kendaraan} pada tanggal {tanggal}, ada beberapa part yang disarankan diganti ({part}). Apakah Bapak/Ibu ingin kami proses/jadwalkan penggantiannya? Terima kasih.";
var FU_DAYS_DEF=14, FU_MAX_DEF=2;
var TIPE_DEF=[
  {g:"City Car & Hatchback",t:["AYLA 1.0","AYLA 1.2","SIGRA 1.0","SIGRA 1.2","SIRION 1.3"]},
  {g:"SUV",t:["ROCKY 1.2","ROCKY 1.0 TURBO","ROCKY E-SMART HYBRID 1.2","TERIOS 1.5"]},
  {g:"MPV",t:["XENIA 1.3","XENIA 1.5","LUXIO 1.5"]},
  {g:"Niaga",t:["GRAN MAX PICK UP 1.3","GRAN MAX PICK UP 1.5","GRAN MAX MINIBUS 1.3","GRAN MAX MINIBUS 1.5","GRAN MAX BLIND VAN 1.3"]}
];
var WA_TAGS=["kendaraan","nopol","tipe","tahun","tanggal","part","daftar_part","sa"];
var WA_TPL=WA_DEF, TIPE=[], CFGUPD=0;

function tipeCopy(l){return l.map(function(g){return {g:g.g,t:g.t.slice()}})}
function tipeClean(l){
  var out=[];
  (Array.isArray(l)?l:[]).forEach(function(g){
    if(!g||typeof g.g!=="string"||!Array.isArray(g.t))return;
    var seen={},t=[];
    g.t.forEach(function(x){x=String(x).trim().toUpperCase();if(x&&x!=="LAINNYA"&&x.length<=60&&!seen[x]){seen[x]=1;t.push(x)}});
    var n=g.g.trim().slice(0,40);
    if(n&&t.length)out.push({g:n,t:t});
  });
  return out;
}
function cfgClean(o){
  o=o||{};
  var wa=(typeof o.wa==="string"&&o.wa.trim())?o.wa.slice(0,1500):WA_DEF;
  var d=parseInt(o.days,10), m=parseInt(o.max,10);
  if(!(d>=1&&d<=365))d=FU_DAYS_DEF;
  if(!(m>=1&&m<=24))m=FU_MAX_DEF;
  var tp=Array.isArray(o.tipe)?tipeClean(o.tipe):null;
  if(!tp||!tp.length)tp=tipeCopy(TIPE_DEF);
  return {wa:wa,days:d,max:m,tipe:tp};
}
function cfgAssign(c,upd){WA_TPL=c.wa;FU_DAYS=c.days;FU_MAX_MONTHS=c.max;TIPE=c.tipe;CFGUPD=upd||0}
function cfgSyncRow(){return {id:2,cfg:true,upd:CFGUPD,wa:WA_TPL,days:FU_DAYS,max:FU_MAX_MONTHS,tipe:TIPE}}
function cfgStore(){try{localStorage.setItem("cfg",JSON.stringify({wa:WA_TPL,days:FU_DAYS,max:FU_MAX_MONTHS,tipe:TIPE}));localStorage.setItem("cfgupd",String(CFGUPD))}catch(e){}}
function cfgLoad(){
  var x=null;try{x=JSON.parse(localStorage.getItem("cfg")||"null")}catch(e){}
  var u=0;try{u=+localStorage.getItem("cfgupd")||0}catch(e){}
  cfgAssign(cfgClean(x),x?u:0);
}
function cfgCommit(){CFGUPD=Date.now();cfgStore();try{sv()}catch(e){}}
function settingsOpen(){return !$("vst").classList.contains("hide")&&!$("stBody").classList.contains("hide")&&panelOpen}
/* dipanggil saat data pengaturan baru datang dari Google Sheet */
function cfgAfterRemote(){
  tipeBuild();fuInfoSet();fuBadge();
  if(!settingsOpen())cfRender();
}
function accAfterRemote(){
  if(ADM&&!accHas(ADM)){lgOut();toast("Akun Anda sudah dihapus dari daftar")}
  accRender();
}

/* ---- Aturan Follow Up ---- */
function fuDaysTxt(){var d=FU_DAYS;return d>=7&&d%7===0?(d/7)+" minggu":d+" hari"}
function fuInfoSet(){
  $("fuInfo").textContent="Muncul "+fuDaysTxt()+" setelah tanggal estimasi dan tetap di tab Jatuh tempo selama belum di-follow up, maksimal "+FU_MAX_MONTHS+" bulan. Setelah ditandai sudah di-follow up, data disembunyikan dari daftar (tetap bisa dicari).";
}
$("cfFuSave").onclick=function(){
  var d=$("cfDays").value.trim(), m=$("cfMax").value.trim();
  if(!/^\d+$/.test(d)||+d<1||+d>365){toast("Hari harus angka 1-365");$("cfDays").focus();return}
  if(!/^\d+$/.test(m)||+m<1||+m>24){toast("Bulan harus angka 1-24");$("cfMax").focus();return}
  FU_DAYS=+d;FU_MAX_MONTHS=+m;cfgCommit();
  fuInfoSet();fuBadge();
  if(!$("vf").classList.contains("hide"))fuRender();
  waPrev();
  toast("Aturan Follow Up tersimpan");
};
digitsInput($("cfDays"));digitsInput($("cfMax"));

/* ---- Pesan WhatsApp Follow Up ---- */
var BL_ID=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
function waTgl(s){var d=pYMD(s);return isNaN(d)?String(s||""):d.getDate()+" "+BL_ID[d.getMonth()]+" "+d.getFullYear()}
function waData(r){
  var pend=fuItems(r).map(function(it){return it.nama});
  return {
    nopol:r.nopol||"",tipe:r.tipe||"",kendaraan:((r.tipe||"")+" "+(r.nopol||"")).trim(),tahun:r.thn||"",
    tanggal:waTgl(r.tgl),part:pend.join(", "),daftar_part:pend.map(function(n){return "- "+n}).join("\n"),sa:cap1(r.sa)
  };
}
function waFill(t,d){return String(t).replace(/\{(\w+)\}/g,function(m,k){return hasOwn(d,k)?d[k]:m})}
function waMsg(r){return waFill(WA_TPL,waData(r))}
function waPrev(){
  var t=new Date();t.setDate(t.getDate()-FU_DAYS);
  var r={nopol:"E 1234 AB",tipe:"XENIA 1.5",thn:"2020",tgl:tYMD(t),sa:"MAR'ANDI",items:[{nama:"KAMPAS REM DEPAN",kp:"Pending"},{nama:"AKI",kp:"Pending"},{nama:"BUSI",kp:"Pending"}]};
  $("cfWaPrev").textContent=waFill($("cfWa").value,waData(r));
}
WA_TAGS.forEach(function(k){
  var b=document.createElement("button");b.type="button";b.textContent="{"+k+"}";
  b.onclick=function(){
    var t=$("cfWa"),s=t.selectionStart,e=t.selectionEnd,v=t.value,tag="{"+k+"}";
    if(typeof s!=="number"){s=e=v.length}
    t.value=v.slice(0,s)+tag+v.slice(e);t.focus();
    var p=s+tag.length;try{t.setSelectionRange(p,p)}catch(x){}
    waPrev();
  };
  $("cfWaTags").appendChild(b);
});
$("cfWa").addEventListener("input",waPrev);
$("cfWaSave").onclick=function(){
  var v=$("cfWa").value.trim();
  if(!v){toast("Isi pesan tidak boleh kosong");$("cfWa").focus();return}
  if(v.length>1500){toast("Pesan terlalu panjang (maks 1500 karakter)");return}
  var bad=[];(v.match(/\{\w+\}/g)||[]).forEach(function(m){if(WA_TAGS.indexOf(m.slice(1,-1))<0&&bad.indexOf(m)<0)bad.push(m)});
  if(bad.length){toast("Penanda tidak dikenal: "+bad.join(" "));return}
  WA_TPL=v;cfgCommit();toast("Pesan WhatsApp tersimpan");
};
$("cfWaReset").onclick=function(){
  if(!confirm("Kembalikan pesan WhatsApp ke teks bawaan untuk semua perangkat?"))return;
  WA_TPL=WA_DEF;cfgCommit();$("cfWa").value=WA_TPL;waPrev();toast("Dikembalikan ke bawaan");
};

/* ---- Tipe Kendaraan ---- */
function tipeBuild(){
  var sel=$("tipe"),v=sel.value;
  sel.innerHTML="";
  var o0=document.createElement("option");o0.value="";o0.textContent="-- Pilih tipe --";sel.appendChild(o0);
  TIPE.forEach(function(g){
    var og=document.createElement("optgroup");og.label=g.g;
    g.t.forEach(function(t){var o=document.createElement("option");o.value=t;o.textContent=t;og.appendChild(o)});
    sel.appendChild(og);
  });
  var ol=document.createElement("option");ol.value="LAINNYA";ol.textContent="LAINNYA (tipe lain / model lama)";sel.appendChild(ol);
  sel.value=v;if(sel.value!==v)sel.value="";
  $("tipe2").classList.toggle("hide",sel.value!=="LAINNYA");
}
function tipeRow(g){
  var r=document.createElement("div");r.className="mp-row";
  var top=document.createElement("div");top.className="mp-top";
  var n=document.createElement("input");n.className="tg-n";n.placeholder="Nama kelompok (mis. SUV)";n.autocomplete="off";n.maxLength=40;n.value=g.g;
  var x=document.createElement("button");x.type="button";x.className="src-x";x.setAttribute("aria-label","Hapus kelompok");x.innerHTML=ic("x");
  x.onclick=function(){if(confirm("Hapus kelompok ini beserta semua tipenya dari daftar?"))r.remove()};
  top.appendChild(n);top.appendChild(x);
  var ta=document.createElement("textarea");ta.className="caps tg-t";ta.rows=5;ta.spellcheck=false;
  ta.setAttribute("autocapitalize","characters");ta.placeholder="Satu tipe per baris";ta.value=g.t.join("\n");
  capsInput(ta);
  r.appendChild(top);r.appendChild(ta);return r;
}
function tipeEd(){var box=$("cfTipe");box.innerHTML="";TIPE.forEach(function(g){box.appendChild(tipeRow(g))})}
$("cfTipeAdd").onclick=function(){var r=tipeRow({g:"",t:[]});$("cfTipe").appendChild(r);r.querySelector(".tg-n").focus()};
$("cfTipeSave").onclick=function(){
  var out=[],err="";
  Array.prototype.forEach.call($("cfTipe").children,function(r){
    if(err)return;
    var n=r.querySelector(".tg-n").value.trim(),lines=r.querySelector(".tg-t").value.split("\n");
    var seen={},t=[];
    lines.forEach(function(x){x=x.trim().toUpperCase();if(x&&x!=="LAINNYA"&&!seen[x]){seen[x]=1;t.push(x)}});
    if(!n&&!t.length)return;
    if(!n){err="Nama kelompok belum diisi";return}
    if(!t.length)return;   /* kelompok kosong dibuang */
    out.push({g:n,t:t});
  });
  if(err){toast(err);return}
  if(!out.length){toast("Isi minimal 1 tipe kendaraan");return}
  TIPE=out;cfgCommit();tipeBuild();tipeEd();toast("Tipe kendaraan tersimpan");
};
$("cfTipeReset").onclick=function(){
  if(!confirm("Kembalikan daftar tipe kendaraan ke bawaan untuk semua perangkat?"))return;
  TIPE=tipeCopy(TIPE_DEF);cfgCommit();tipeBuild();tipeEd();toast("Dikembalikan ke bawaan");
};

/* ---- Akun Login ---- */
function accCommit(){ACC.upd=Date.now();accStore();try{sv()}catch(e){}}
function accSetPw(u,p){
  if(p.length<6){toast("Password minimal 6 karakter");return false}
  if(p.length>64){toast("Password maksimal 64 karakter");return false}
  ACC.users[u]=pwNew(u,p,rndSalt());accCommit();return true;
}
function accRender(){
  var box=$("cfAcc");if(!box)return;box.innerHTML="";
  var names=["admin"].concat(Object.keys(ACC.users).filter(function(k){return k!=="admin"}).sort());
  names.forEach(function(u){
    var row=document.createElement("div");row.className="mp-row";
    var top=document.createElement("div");top.className="mp-top";top.style.marginBottom="0";top.style.alignItems="center";
    var nm=document.createElement("div");nm.className="acc-name";
    nm.innerHTML="<b>"+esc(u)+"</b>"+(u==="admin"?'<span class="acc-tag">bawaan</span>':"")+(u===ADM?'<span class="acc-tag">Anda</span>':"");
    var pb=document.createElement("button");pb.type="button";pb.className="fu-edit";pb.innerHTML=ic("edit")+"Ganti password";
    top.appendChild(nm);top.appendChild(pb);
    if(u!=="admin"){
      var db=document.createElement("button");db.type="button";db.className="del-btn";db.setAttribute("aria-label","Hapus akun");db.title="Hapus akun";db.innerHTML=ic("trash");
      db.onclick=function(){
        if(u===ADM){toast("Tidak bisa menghapus akun yang sedang dipakai");return}
        if(!confirm("Hapus akun \""+u+"\"? Akun ini tidak bisa login lagi di semua perangkat."))return;
        delete ACC.users[u];accCommit();accRender();toast("Akun dihapus");
      };
      top.appendChild(db);
    }
    row.appendChild(top);
    var pw=document.createElement("div");pw.className="hide";pw.style.marginTop="10px";
    var pi=document.createElement("input");pi.type="password";pi.autocomplete="new-password";pi.placeholder="Password baru (minimal 6 karakter)";
    var br=document.createElement("div");br.className="btn-row";br.style.marginTop="8px";
    var ok=document.createElement("button");ok.type="button";ok.className="b";ok.textContent="Simpan password";
    var no=document.createElement("button");no.type="button";no.className="b o";no.textContent="Batal";
    br.appendChild(ok);br.appendChild(no);pw.appendChild(pi);pw.appendChild(br);row.appendChild(pw);
    pb.onclick=function(){pw.classList.toggle("hide");if(!pw.classList.contains("hide"))pi.focus()};
    no.onclick=function(){pi.value="";pw.classList.add("hide")};
    ok.onclick=function(){if(accSetPw(u,pi.value)){pi.value="";pw.classList.add("hide");toast("Password "+u+" diganti")}};
    pi.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();ok.click()}});
    box.appendChild(row);
  });
}
$("cfAadd").onclick=function(){
  var u=$("cfAu").value.trim().toLowerCase(),p=$("cfAp").value;
  if(!/^[a-z0-9]{3,20}$/.test(u)){toast("Username 3-20 huruf/angka, tanpa spasi");$("cfAu").focus();return}
  if(accHas(u)){toast("Username sudah dipakai");$("cfAu").focus();return}
  if(!accSetPw(u,p)){$("cfAp").focus();return}
  $("cfAu").value="";$("cfAp").value="";accRender();toast("Akun \""+u+"\" ditambahkan");
};

/* ---- Status Sistem ---- */
function sysFmt(ts){
  if(!ts)return "Belum ada";
  var d=new Date(ts),p=function(n){return ("0"+n).slice(-2)};
  return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());
}
function sysRender(){
  var sec=$("sysSec");if(!sec||!sec.open||!window.SYS)return;
  var s=SYS.state(),st;
  if(s.busy)st="Menyinkronkan...";
  else if(!navigator.onLine)st="Offline";
  else if(s.lastErr)st="Gagal sinkron";
  else if(s.pending||s.del)st="Menunggu kirim";
  else if(s.lastOk)st="Tersinkron";
  else st="Menghubungkan...";
  var rows=[
    ["Versi aplikasi","v"+APP_VER],
    ["Koneksi internet",navigator.onLine?"Online":"Offline"],
    ["Status sinkron",st],
    ["Sinkron terakhir",s.lastOk?sysFmt(s.lastOk):"Belum ada (sesi ini)"],
    ["Data estimasi di perangkat",DB.rows.length+" data"],
    ["Menunggu kirim ke Sheet",s.pending+" data"],
    ["Antrean hapus",s.del+" data"+(s.delBlocked?" (Code.gs belum mendukung hapus)":"")],
    ["Login sebagai",ADM||USR||"-"]
  ];
  $("sysBox").innerHTML=rows.map(function(r){return '<div class="sys-row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join("");
}
function sysOut(t){var o=$("sysOut");o.classList.remove("hide");o.textContent=t}
$("sysTest").onclick=function(){
  var b=this;if(b.disabled)return;b.disabled=true;sysOut("Menguji koneksi...");
  SYS.test(function(ok,msg){b.disabled=false;sysOut((ok?"OK. ":"Gagal. ")+msg);sysRender()});
};
$("sysPull").onclick=function(){SYS.pull(true);sysOut("Memuat ulang dari Google Sheet...");setTimeout(sysRender,1500)};
$("sysPush").onclick=function(){
  var s=SYS.state();
  if(!s.pending&&!s.del){sysOut("Semua data sudah terkirim. Tidak ada yang menunggu.");return}
  SYS.push();sysOut("Mengirim "+(s.pending+s.del)+" data ke Google Sheet...");setTimeout(sysRender,1500);
};
$("sysSec").addEventListener("toggle",sysRender);
setInterval(sysRender,5000);

/* ---- render semua bagian pengaturan lanjutan ---- */
function cfRender(){
  $("cfWa").value=WA_TPL;waPrev();
  $("cfDays").value=FU_DAYS;$("cfMax").value=FU_MAX_MONTHS;
  tipeEd();accRender();sysRender();
}
cfgLoad();tipeBuild();fuInfoSet();fuBadge();cfRender();
try{["rmdlist","rmdTpl","rmdCd","rmdRpt"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}
/* dijalankan setelah semua file menu termuat (dulu di login.js; butuh fuBadge dari followup.js) */
lgApply();
