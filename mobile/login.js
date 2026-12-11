/* Login (diverifikasi di server), sesi, hak akses menu, versi aplikasi (APP_VER), SHEET_ON */
/* NAIKKAN VERSI SETIAP ADA EDIT: kecil=patch (x.x.+1), fitur=minor (x.+1.0), besar=major (+1.0.0) */
var APP_VER="3.2.1";
/* SHEET_ON=true = terhubung Google Sheet (data estimasi & akun). Untuk uji coba tanpa Sheet, ubah ke false. */
var SHEET_ON=true;
function hasOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
var ADM="";        /* admin yang sedang login (semua menu + Pengaturan) */
var USR="";        /* akun peran (SA / Sparepart) yang sedang login */
var USR_ROLE="";   /* "sa" atau "sp" */
/* Sesi disimpan di localStorage (tetap login setelah browser/aplikasi ditutup, sampai kedaluwarsa dari server atau tekan Keluar). Hak akses SEBENARNYA dicek di server pada setiap permintaan. */
function sesSet(x){
  SES={u:x.u,r:x.r,s:x.s,e:x.e};
  ADM=x.r==="admin"?x.u:"";USR=(x.r==="sa"||x.r==="sp")?x.u:"";USR_ROLE=USR?x.r:"";
  try{localStorage.setItem("ses",JSON.stringify(SES))}catch(e){}
}
function sesClear(){
  SES={u:"",r:"",s:"",e:0};ADM="";USR="";USR_ROLE="";
  try{["ses","admu","usr"].forEach(function(k){localStorage.removeItem(k);sessionStorage.removeItem(k)})}catch(e){}
}
try{var _s=JSON.parse(localStorage.getItem("ses")||sessionStorage.getItem("ses")||"null");if(_s&&_s.s&&_s.e>Date.now()&&/^(admin|sa|sp)$/.test(_s.r))sesSet(_s);else{localStorage.removeItem("ses");sessionStorage.removeItem("ses")}}catch(e){}
function sesExpired(){sesClear();lgApply();toast("Sesi berakhir, silakan login lagi")}
/* Hak akses menu: m=Mekanik, sp=Sparepart, sa=Service Advisor, fu=Follow Up, db=Database, lp=Laporan, opl=Laporan Penjualan OPL (wajib login), st=Pengaturan */
function perm(r){
  if(r==="h")return true;
  if(ADM)return true;
  if(USR){if(r==="st"||r==="lp"||r==="opl"||r==="pkl")return false;if(USR_ROLE==="sp"&&r==="fu")return false;return true}   /* SA & Sparepart: tanpa Pengaturan, Laporan, OPL, PKL. Sparepart juga tanpa Follow Up */
  return r==="m";   /* tanpa login: hanya Mekanik */
}
function canDel(){return !!(ADM||USR)}
function stGate(){Array.prototype.forEach.call(document.querySelectorAll("#stBody details"),function(d){d.open=false});stRender()}
function lgApply(){
  [["tm","m"],["ts","sp"],["ta","sa"],["tf","fu"],["tdb","db"],["tlp","lp"],["topl","opl"],["tpkl","pkl"],["tst","st"]].forEach(function(p){$(p[0]).classList.toggle("hide",!perm(p[1]))});
  $("srcBtn").classList.toggle("hide",!(ADM||USR));
  if(!(ADM||USR)&&!$("srcSheet").classList.contains("hide"))srcClose();
  var inn=!!(ADM||USR);
  $("lgBtn").classList.toggle("hide",inn);$("lgOutBtn").classList.toggle("hide",!inn);
  $("lgOutTxt").textContent=inn?"Keluar ("+(ADM||USR)+")":"Keluar";
  myAccShow();
  if(window.renderHomeDash)renderHomeDash();
  [["vm","m"],["vf","fu"],["vdb","db"],["vlp","lp"],["vopl","opl"],["vpkl","pkl"],["vst","st"]].forEach(function(v){if(!$(v[0]).classList.contains("hide")&&!perm(v[1]))goHome()});
  if(!$("vs").classList.contains("hide")&&!perm(role))goHome();
  if(!$("vdb").classList.contains("hide"))dbRender();
  fuBadge();if(!$("vf").classList.contains("hide"))fuRender();
}
function lgOpen(){$("lgModal").classList.remove("hide");$("lgU").value="";$("lgP").value="";setTimeout(function(){$("lgU").focus()},30)}
function lgClose(){$("lgModal").classList.add("hide")}
var EM_MASK="";   /* email pemulihan akun yang login (disamarkan oleh server) */
var lgBusy=false;
function lgErr(d){
  var e=d&&d.error;
  return e==="kredensial"?"Username atau password salah":e==="terkunci"?"Terlalu banyak percobaan. Coba lagi dalam 10 menit":e==="sibuk"?"Server sibuk, coba lagi sebentar lagi":e==="versi"?"Aplikasi perlu diperbarui. Muat ulang halaman":"Login ditolak"+(e?" ("+e+")":"");
}
function lgSubmit(){
  if(lgBusy)return;
  var u=$("lgU").value.trim().toLowerCase(),p=$("lgP").value,b=$("lgGo"),tx=b.textContent;
  if(!u||!p){toast("Isi username dan password");return}
  if(!navigator.onLine){toast("Login butuh koneksi internet");return}
  lgBusy=true;b.disabled=true;b.textContent="Memeriksa…";
  gsCall({op:"login",u:u,p:p},30000).then(function(d){
    if(d&&d.ok){
      sesSet(d);EM_MASK=d.em||"";lgClose();lgApply();toast("Login berhasil");
      if(window.syncNow)syncNow();
      if(USR_ROLE)openRole(USR_ROLE);
      if(d.ganti)setTimeout(function(){pwOpen(true)},500);
      else if(d.r==="admin"&&!d.em)setTimeout(function(){toast("Atur email pemulihan di Pengaturan > Akun Login agar bisa reset password sendiri")},1500);
    }else{toast(lgErr(d));$("lgP").value="";$("lgP").focus()}
  }).catch(function(e){toast("Tidak bisa terhubung ke server ("+errMsg(e)+")")})
  .then(function(){lgBusy=false;b.disabled=false;b.textContent=tx});
}
function lgOut(){sesClear();lgApply();toast("Anda sudah keluar")}
$("lgBtn").onclick=lgOpen;
$("lgOutBtn").onclick=lgOut;
$("lgGo").onclick=lgSubmit;$("lgX").onclick=lgClose;
$("lgModal").addEventListener("click",function(e){if(e.target===this)lgClose()});
["lgU","lgP"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();lgSubmit()}})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("lgModal").classList.contains("hide"))lgClose();if(e.key==="Escape"&&!$("pwModal").classList.contains("hide"))pwClose()});

/* ---- Ganti password sendiri ---- */
function pwOpen(forced){
  $("pwModal").classList.remove("hide");["pwO","pwN","pwN2"].forEach(function(i){$(i).value=""});
  $("pwNote").classList.toggle("hide",!forced);
  $("pwE").value="";$("pwEp").value="";emShow();
  setTimeout(function(){$("pwO").focus()},30);
}
function pwClose(){$("pwModal").classList.add("hide")}
var pwBusy=false;
function pwSubmit(){
  if(pwBusy)return;
  var o=$("pwO").value,n=$("pwN").value,n2=$("pwN2").value,b=$("pwGo"),tx=b.textContent;
  if(!o){toast("Isi password lama");$("pwO").focus();return}
  if(n.length<8||n.length>64){toast("Password baru 8 sampai 64 karakter");$("pwN").focus();return}
  if(n!==n2){toast("Konfirmasi password tidak sama");$("pwN2").focus();return}
  if(n===o){toast("Password baru harus berbeda dari yang lama");return}
  pwBusy=true;b.disabled=true;b.textContent="Menyimpan…";
  gsCall({op:"me.pass",old:o,nw:n},30000).then(function(d){
    if(d&&d.ok){sesSet({u:SES.u,r:SES.r,s:d.s,e:d.e});pwClose();toast("Password diganti")}
    else toast(d&&d.error==="kredensial"?"Password lama salah":d&&d.error==="terkunci"?"Terlalu banyak percobaan. Coba lagi nanti":"Gagal mengganti password"+(d&&d.error?" ("+d.error+")":""));
  }).catch(function(e){toast("Tidak bisa terhubung ke server ("+errMsg(e)+")")})
  .then(function(){pwBusy=false;b.disabled=false;b.textContent=tx});
}
function myAccShow(){var b=$("myAccInfo");if(b)b.textContent=SES.s?"Login sebagai "+SES.u+" ("+SES.r+"). Email pemulihan: "+(EM_MASK||"belum diatur")+".":""}
function emShow(){myAccShow();$("emNow").textContent=EM_MASK?"Email pemulihan saat ini: "+EM_MASK:"Belum ada email pemulihan. Tanpa email, password hanya bisa direset oleh admin lain atau pemilik script."}
var emBusy=false;
function emSubmit(){
  if(emBusy)return;
  var e=$("pwE").value.trim().toLowerCase(),p=$("pwEp").value,b=$("emGo"),tx=b.textContent;
  if(e&&!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)){toast("Format email tidak valid");$("pwE").focus();return}
  if(!p){toast("Isi password saat ini untuk konfirmasi");$("pwEp").focus();return}
  emBusy=true;b.disabled=true;b.textContent="Menyimpan…";
  gsCall({op:"me.email",email:e,pw:p},30000).then(function(d){
    if(d&&d.ok){EM_MASK=d.em||"";emShow();$("pwE").value="";$("pwEp").value="";toast(e?"Email pemulihan disimpan":"Email pemulihan dihapus")}
    else toast(d&&d.error==="kredensial"?"Password salah":d&&d.error==="email"?"Format email tidak valid":d&&d.error==="terkunci"?"Terlalu banyak percobaan. Coba lagi nanti":"Gagal menyimpan email"+(d&&d.error?" ("+d.error+")":""));
  }).catch(function(x){toast("Tidak bisa terhubung ke server ("+errMsg(x)+")")})
  .then(function(){emBusy=false;b.disabled=false;b.textContent=tx});
}
$("emGo").onclick=emSubmit;
$("pwOpenBtn").onclick=function(){pwOpen(false)};
$("pwGo").onclick=pwSubmit;$("pwX").onclick=pwClose;
$("pwModal").addEventListener("click",function(e){if(e.target===this)pwClose()});
["pwO","pwN","pwN2"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();pwSubmit()}})});

/* ---- Lupa password: kode 6 digit dikirim ke email pemulihan ---- */
function rsOpen(u){
  $("rsModal").classList.remove("hide");$("rsS1").classList.remove("hide");$("rsS2").classList.add("hide");
  $("rsU").value=u||"";["rsC","rsN","rsN2"].forEach(function(i){$(i).value=""});
  setTimeout(function(){$("rsU").focus()},30);
}
function rsClose(){$("rsModal").classList.add("hide")}
var rsBusy=false;
function rsMsg(d){
  var e=d&&d.error;
  return e==="terkunci"?"Terlalu banyak percobaan. Coba lagi dalam 1 jam":e==="kode"?"Kode salah atau sudah kedaluwarsa":e==="password"?"Password baru 8 sampai 64 karakter":e==="sibuk"?"Server sibuk, coba lagi sebentar lagi":"Gagal"+(e?" ("+e+")":"");
}
function rsSend(){
  if(rsBusy)return;
  var u=$("rsU").value.trim().toLowerCase(),b=$("rsSend"),tx=b.textContent;
  if(!/^[a-z0-9]{3,20}$/.test(u)){toast("Isi username dengan benar");$("rsU").focus();return}
  if(!navigator.onLine){toast("Butuh koneksi internet");return}
  rsBusy=true;b.disabled=true;b.textContent="Mengirim…";
  gsCall({op:"pw.lupa",u:u},30000).then(function(d){
    if(d&&d.ok){$("rsS1").classList.add("hide");$("rsS2").classList.remove("hide");setTimeout(function(){$("rsC").focus()},30)}
    else toast(rsMsg(d));
  }).catch(function(e){toast("Tidak bisa terhubung ke server ("+errMsg(e)+")")})
  .then(function(){rsBusy=false;b.disabled=false;b.textContent=tx});
}
function rsReset(){
  if(rsBusy)return;
  var u=$("rsU").value.trim().toLowerCase(),c=$("rsC").value.replace(/\D/g,""),n=$("rsN").value,n2=$("rsN2").value,b=$("rsGo"),tx=b.textContent;
  if(c.length!==6){toast("Kode terdiri dari 6 digit");$("rsC").focus();return}
  if(n.length<8||n.length>64){toast("Password baru 8 sampai 64 karakter");$("rsN").focus();return}
  if(n!==n2){toast("Konfirmasi password tidak sama");$("rsN2").focus();return}
  rsBusy=true;b.disabled=true;b.textContent="Menyimpan…";
  gsCall({op:"pw.reset",u:u,code:c,nw:n},30000).then(function(d){
    if(d&&d.ok){rsClose();toast("Password diganti. Silakan login dengan password baru");lgOpen();$("lgU").value=u;$("lgP").value="";$("lgP").focus()}
    else toast(rsMsg(d));
  }).catch(function(e){toast("Tidak bisa terhubung ke server ("+errMsg(e)+")")})
  .then(function(){rsBusy=false;b.disabled=false;b.textContent=tx});
}
$("lgForgot").onclick=function(e){e.preventDefault();var u=$("lgU").value;lgClose();rsOpen(u)};
$("rsSend").onclick=rsSend;$("rsGo").onclick=rsReset;$("rsX").onclick=rsClose;
$("rsAgain").onclick=function(){$("rsS2").classList.add("hide");$("rsS1").classList.remove("hide")};
$("rsModal").addEventListener("click",function(e){if(e.target===this)rsClose()});
$("rsU").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();rsSend()}});
["rsC","rsN","rsN2"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();rsReset()}})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("rsModal").classList.contains("hide"))rsClose()});
