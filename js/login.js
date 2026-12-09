/* Login, akun, hak akses menu, versi aplikasi (APP_VER), SHEET_ON */
/* ---- Login (username + password): membuka menu Pengaturan dan tombol hapus Database ---- */
function pwHash(t){var a=5381,b=0;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);a=((a<<5)+a+c)>>>0;b=(c+(b<<6)+(b<<16)-b)>>>0}return a+"-"+b}
var ADM_USERS={admin:"4182560653-2358517900"};   /* akun bawaan (hash lama); password bisa diganti lewat Pengaturan > Akun Login */
/* NAIKKAN VERSI SETIAP ADA EDIT: kecil=patch (x.x.+1), fitur=minor (x.+1.0), besar=major (+1.0.0) */
var APP_VER="2.2.1";
/* SHEET_ON=true = terhubung Google Sheet (data estimasi & akun). Untuk uji coba tanpa Sheet, ubah ke false. */
var SHEET_ON=true;    /* true = data estimasi & akun tersambung ke Google Sheet. Untuk uji coba tanpa Sheet, ubah ke false */
function hasOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
/* SHA-256 (sinkron, tanpa pustaka) untuk akun yang dibuat dari Pengaturan */
var SHA_K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256(str){
  var s=unescape(encodeURIComponent(str)),l=s.length,n=(((l+8)>>6)+1)*16,w=[],i,j;
  for(i=0;i<n;i++)w[i]=0;
  for(i=0;i<l;i++)w[i>>2]|=s.charCodeAt(i)<<(24-(i%4)*8);
  w[l>>2]|=0x80<<(24-(l%4)*8);
  w[n-1]=l*8;
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  function rr(x,k){return (x>>>k)|(x<<(32-k))}
  for(var off=0;off<n;off+=16){
    var m=new Array(64);
    for(j=0;j<64;j++){
      if(j<16)m[j]=w[off+j]|0;
      else{
        var s0=rr(m[j-15],7)^rr(m[j-15],18)^(m[j-15]>>>3),s1=rr(m[j-2],17)^rr(m[j-2],19)^(m[j-2]>>>10);
        m[j]=(m[j-16]+s0+m[j-7]+s1)|0;
      }
    }
    var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(j=0;j<64;j++){
      var S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+SHA_K[j]+m[j])|0;
      var S0=rr(a,2)^rr(a,13)^rr(a,22),mj=(a&b)^(a&c)^(b&c),t2=(S0+mj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
    }
    H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
  }
  return H.map(function(x){return ("00000000"+(x>>>0).toString(16)).slice(-8)}).join("");
}
function rndSalt(){
  var a=[],i;
  try{var u=new Uint8Array(8);crypto.getRandomValues(u);for(i=0;i<8;i++)a.push(("0"+u[i].toString(16)).slice(-2))}
  catch(e){a=[];for(i=0;i<8;i++)a.push(("0"+Math.floor(Math.random()*256).toString(16)).slice(-2))}
  return a.join("");
}
function pwNew(u,p,salt){var h=sha256(salt+":"+u+":"+p);for(var i=0;i<2000;i++)h=sha256(h+salt+p);return "s2$"+salt+"$"+h}
var ACC={users:{},upd:0};
function accClean(o){var r={};if(o&&typeof o==="object")Object.keys(o).forEach(function(k){if(/^[a-z0-9]{3,20}$/.test(k)&&typeof o[k]==="string"&&o[k].length<200)r[k]=o[k]});return r}
try{var _a=JSON.parse(localStorage.getItem("acc")||"null");if(_a){ACC.users=accClean(_a.users);ACC.upd=+_a.upd||0}}catch(e){}
function accStore(){try{localStorage.setItem("acc",JSON.stringify({users:ACC.users,upd:ACC.upd}))}catch(e){}}
function accSyncRow(){var u={};Object.keys(ACC.users).sort().forEach(function(k){u[k]=ACC.users[k]});return {id:3,acc:true,upd:ACC.upd,users:u}}
function accHas(u){return u==="admin"||hasOwn(ACC.users,u)}
function accHash(u){if(hasOwn(ACC.users,u))return ACC.users[u];return u==="admin"?ADM_USERS.admin:""}
function accVerify(u,p){
  var h=accHash(u);if(!h)return false;
  if(h.indexOf("s2$")===0){var sp=h.split("$");return pwNew(u,p,sp[1])===h}
  return pwHash(p)===h;
}
function admOk(u){return accHas(u)}
var ADM="";   /* admin yang sedang login (semua menu + Pengaturan) */
var USR="";   /* akun peran (SA / Sparepart) yang sedang login */
/* Akun peran: hanya hash (SHA-256 + salt) yang disimpan, bukan password. sa = Service Advisor, sp = Sparepart. */
var USR_ACC={
  maran008:{r:"sa",h:"s2$e7cc8749a9c9d6bf$a086741cda3af1ee44aa57d7d460cd96c4ef6a2d525b3c364d59687d9b7175b6"},
  kodir123:{r:"sp",h:"s2$cfdfd18a5b481689$f09e8245af127383d303fe2b07610d92232c9a47e72b697ffb282d014cff9e92"}
};
try{var _u=sessionStorage.getItem("admu")||"";if(admOk(_u))ADM=_u}catch(e){}
try{if(!ADM){var _r=sessionStorage.getItem("usr")||"";if(hasOwn(USR_ACC,_r))USR=_r}}catch(e){}
/* Hak akses menu: m=Mekanik, sp=Sparepart, sa=Service Advisor, fu=Follow Up, db=Database, lp=Laporan, opl=Laporan Penjualan OPL (wajib login), st=Pengaturan */
function perm(r){
  if(r==="h")return true;
  if(ADM)return true;
  if(USR){if(r==="st"||r==="lp")return false;if(r==="fu"&&USR_ACC[USR].r==="sp")return false;return true}
  return r==="m";   /* tanpa login: hanya Mekanik */
}
function canDel(){return !!(ADM||USR)}
function stGate(){Array.prototype.forEach.call(document.querySelectorAll("#stBody details"),function(d){d.open=false});stRender()}
function lgApply(){
  [["tm","m"],["ts","sp"],["ta","sa"],["tf","fu"],["tdb","db"],["tlp","lp"],["topl","opl"],["tpkl","pkl"],["tst","st"]].forEach(function(p){$(p[0]).classList.toggle("hide",!perm(p[1]))});
  $("srcBtn").classList.toggle("hide",!(ADM||USR));
  if(!(ADM||USR)&&!$("srcSheet").classList.contains("hide"))srcClose();
  $("lgTxt").textContent=(ADM||USR)?"Keluar ("+(ADM||USR)+")":"Login";
  [["vm","m"],["vf","fu"],["vdb","db"],["vlp","lp"],["vopl","opl"],["vpkl","pkl"],["vst","st"]].forEach(function(v){if(!$(v[0]).classList.contains("hide")&&!perm(v[1]))goHome()});
  if(!$("vs").classList.contains("hide")&&!perm(role))goHome();
  if(!$("vdb").classList.contains("hide"))dbRender();
  fuBadge();if(!$("vf").classList.contains("hide"))fuRender();
}
function lgOpen(){$("lgModal").classList.remove("hide");$("lgU").value="";$("lgP").value="";setTimeout(function(){$("lgU").focus()},30)}
function lgClose(){$("lgModal").classList.add("hide")}
var lgFail=0,lgLock=0;
function lgSubmit(){
  var now=Date.now();
  if(now<lgLock){toast("Terlalu banyak percobaan. Coba lagi dalam "+Math.ceil((lgLock-now)/1000)+" detik");return}
  var u=$("lgU").value.trim().toLowerCase(),p=$("lgP").value,ra=hasOwn(USR_ACC,u)?USR_ACC[u]:null;
  if(ra&&pwNew(u,p,ra.h.split("$")[1])===ra.h){
    lgFail=0;ADM="";USR=u;try{sessionStorage.removeItem("admu");sessionStorage.setItem("usr",u)}catch(e){}
    lgClose();lgApply();toast("Login berhasil");openRole(ra.r==="sa"?"sa":"sp");
  }else if(!ra&&accVerify(u,p)){
    lgFail=0;USR="";ADM=u;try{sessionStorage.removeItem("usr");sessionStorage.setItem("admu",u)}catch(e){}
    lgClose();lgApply();toast("Login berhasil");
  }else{
    if(++lgFail>=5){lgFail=0;lgLock=Date.now()+60000;toast("Terlalu banyak percobaan. Coba lagi dalam 60 detik")}
    else toast("Username atau password salah");
    $("lgP").value="";$("lgP").focus()}
}
function lgOut(){ADM="";USR="";try{sessionStorage.removeItem("admu");sessionStorage.removeItem("usr")}catch(e){}lgApply();toast("Anda sudah keluar")}
$("lgBtn").onclick=function(){if(ADM||USR)lgOut();else lgOpen()};
$("lgGo").onclick=lgSubmit;$("lgX").onclick=lgClose;
$("lgModal").addEventListener("click",function(e){if(e.target===this)lgClose()});
["lgU","lgP"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();lgSubmit()}})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("lgModal").classList.contains("hide"))lgClose()});
