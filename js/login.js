/* Login (diverifikasi di server), sesi, hak akses menu, versi aplikasi (APP_VER), SHEET_ON */
/* NAIKKAN VERSI SETIAP ADA EDIT: kecil=patch (x.x.+1), fitur=minor (x.+1.0), besar=major (+1.0.0) */
var APP_VER="3.0.0";
/* SHEET_ON=true = terhubung Google Sheet (data estimasi & akun). Untuk uji coba tanpa Sheet, ubah ke false. */
var SHEET_ON=true;
function hasOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
var ADM="";        /* admin yang sedang login (semua menu + Pengaturan) */
var USR="";        /* akun peran (SA / Sparepart) yang sedang login */
var USR_ROLE="";   /* "sa" atau "sp" */
/* Sesi disimpan di sessionStorage (hilang saat tab ditutup). Hak akses SEBENARNYA dicek di server pada setiap permintaan. */
function sesSet(x){
  SES={u:x.u,r:x.r,s:x.s,e:x.e};
  ADM=x.r==="admin"?x.u:"";USR=(x.r==="sa"||x.r==="sp")?x.u:"";USR_ROLE=USR?x.r:"";
  try{sessionStorage.setItem("ses",JSON.stringify(SES))}catch(e){}
}
function sesClear(){
  SES={u:"",r:"",s:"",e:0};ADM="";USR="";USR_ROLE="";
  try{["ses","admu","usr"].forEach(function(k){sessionStorage.removeItem(k)})}catch(e){}
}
try{var _s=JSON.parse(sessionStorage.getItem("ses")||"null");if(_s&&_s.s&&_s.e>Date.now()&&/^(admin|sa|sp)$/.test(_s.r))sesSet(_s);else sessionStorage.removeItem("ses")}catch(e){}
function sesExpired(){sesClear();lgApply();toast("Sesi berakhir, silakan login lagi")}
/* Hak akses menu: m=Mekanik, sp=Sparepart, sa=Service Advisor, fu=Follow Up, db=Database, lp=Laporan, opl=Laporan Penjualan OPL (wajib login), st=Pengaturan */
function perm(r){
  if(r==="h")return true;
  if(ADM)return true;
  if(USR){if(r==="st"||r==="lp")return false;if(r==="fu"&&USR_ROLE==="sp")return false;return true}
  return r==="m";   /* tanpa login: hanya Mekanik */
}
function canDel(){return !!(ADM||USR)}
function stGate(){Array.prototype.forEach.call(document.querySelectorAll("#stBody details"),function(d){d.open=false});stRender()}
function lgApply(){
  [["tm","m"],["ts","sp"],["ta","sa"],["tf","fu"],["tdb","db"],["tlp","lp"],["topl","opl"],["tpkl","pkl"],["tst","st"]].forEach(function(p){$(p[0]).classList.toggle("hide",!perm(p[1]))});
  $("srcBtn").classList.toggle("hide",!(ADM||USR));
  if(!(ADM||USR)&&!$("srcSheet").classList.contains("hide"))srcClose();
  $("lgTxt").textContent=(ADM||USR)?"Keluar ("+(ADM||USR)+")":"Login";
  $("pwBtn").classList.toggle("hide",!(ADM||USR));
  [["vm","m"],["vf","fu"],["vdb","db"],["vlp","lp"],["vopl","opl"],["vpkl","pkl"],["vst","st"]].forEach(function(v){if(!$(v[0]).classList.contains("hide")&&!perm(v[1]))goHome()});
  if(!$("vs").classList.contains("hide")&&!perm(role))goHome();
  if(!$("vdb").classList.contains("hide"))dbRender();
  fuBadge();if(!$("vf").classList.contains("hide"))fuRender();
}
function lgOpen(){$("lgModal").classList.remove("hide");$("lgU").value="";$("lgP").value="";setTimeout(function(){$("lgU").focus()},30)}
function lgClose(){$("lgModal").classList.add("hide")}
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
      sesSet(d);lgClose();lgApply();toast("Login berhasil");
      if(window.syncNow)syncNow();
      if(USR_ROLE)openRole(USR_ROLE);
      if(d.ganti)setTimeout(function(){pwOpen(true)},500);
    }else{toast(lgErr(d));$("lgP").value="";$("lgP").focus()}
  }).catch(function(e){toast("Tidak bisa terhubung ke server ("+errMsg(e)+")")})
  .then(function(){lgBusy=false;b.disabled=false;b.textContent=tx});
}
function lgOut(){sesClear();lgApply();toast("Anda sudah keluar")}
$("lgBtn").onclick=function(){if(ADM||USR)lgOut();else lgOpen()};
$("lgGo").onclick=lgSubmit;$("lgX").onclick=lgClose;
$("lgModal").addEventListener("click",function(e){if(e.target===this)lgClose()});
["lgU","lgP"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();lgSubmit()}})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("lgModal").classList.contains("hide"))lgClose();if(e.key==="Escape"&&!$("pwModal").classList.contains("hide"))pwClose()});

/* ---- Ganti password sendiri ---- */
function pwOpen(forced){
  $("pwModal").classList.remove("hide");["pwO","pwN","pwN2"].forEach(function(i){$(i).value=""});
  $("pwNote").classList.toggle("hide",!forced);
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
$("pwBtn").onclick=function(){pwOpen(false)};
$("pwGo").onclick=pwSubmit;$("pwX").onclick=pwClose;
$("pwModal").addEventListener("click",function(e){if(e.target===this)pwClose()});
["pwO","pwN","pwN2"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();pwSubmit()}})});
