/* Man Power (Pengaturan) dan Hubungi Mekanik via WhatsApp */
/* ---- Man Power (Pengaturan) & Hubungi Mekanik via WhatsApp ---- */
var POS=["Mekanik","Service Advisor","Foreman","Sparepart","Admin"];
var MP_DEF=[
  {n:"INDRA",p:"Mekanik",hp:"+62 896-0883-5457"},
  {n:"ARYA",p:"Mekanik",hp:"+62 813-1926-7434"},
  {n:"FIRDIAN",p:"Mekanik",hp:"089660433461"},
  {n:"SUTRISNA",p:"Mekanik",hp:"+62 818-0211-6244"},
  {n:"RINANDA",p:"Mekanik",hp:"+62 821-1823-9298"},
  {n:"FIRMAN",p:"Mekanik",hp:"+62 899-9372-717"},
  {n:"MAR'ANDI",p:"Service Advisor",hp:""}
];
var MP=[];
function ldMp(){
  var x=null;try{x=JSON.parse(localStorage.getItem("mp")||"null")}catch(e){}
  if(!Array.isArray(x)){
    var old={};try{old=JSON.parse(localStorage.getItem("mekhp")||"null")||{}}catch(e){}
    x=MP_DEF.map(function(d){return {n:d.n,p:d.p,hp:old[d.n]||d.hp}});
  }
  MP=x;
  try{MPUPD=+localStorage.getItem("mpupd")||0}catch(e){MPUPD=0}
}
var MPUPD=0;
function mpClean(l){return (Array.isArray(l)?l:[]).filter(function(m){return m&&m.n}).map(function(m){return {n:String(m.n),p:String(m.p||"Mekanik"),hp:String(m.hp||"")}})}
function mpSyncRow(){return {id:1,mp:true,upd:MPUPD,list:MP}}
function mpStore(){try{localStorage.setItem("mp",JSON.stringify(MP));localStorage.setItem("mpupd",String(MPUPD))}catch(e){}}
function hpOf(n){var f=MP.filter(function(m){return m.n===n})[0];return f?f.hp:""}
function mpApply(){
  MEK=MP.filter(function(m){return m.p==="Mekanik"}).map(function(m){return m.n});
  SA=MP.filter(function(m){return m.p==="Service Advisor"}).map(function(m){return m.n});
  selM=selM.filter(function(n){return MEK.indexOf(n)>-1});
  if(SA.indexOf(selSA)<0)selSA="";
  chips($("mek"),MEK,true);chips($("sa"),SA,false);
  Array.prototype.forEach.call($("mek").children,function(c){c.classList.toggle("on",selM.indexOf(c.textContent)>-1)});
  Array.prototype.forEach.call($("sa").children,function(c){c.classList.toggle("on",c.textContent===selSA)});
}
ldMp();mpApply();
function waNum(h){var d=String(h||"").replace(/\D/g,"");if(!d)return "";if(d.indexOf("0")===0)d="62"+d.slice(1);else if(d.indexOf("62")!==0)d="62"+d;return d}
function cap1(n){n=String(n||"").toLowerCase();return n.charAt(0).toUpperCase()+n.slice(1)}
function hmMsg(nama,r){
  var its=r.items||[];
  function g(k){return its.filter(function(it){return it.kp===k}).map(function(it){return "- "+it.nama})}
  var m="Halo "+cap1(nama)+", berikut hasil konfirmasi estimasi kendaraan "+((r.tipe||"")+" "+r.nopol).trim()+" ("+fmtD(r.tgl)+").\n";
  var gl=g("Diganti");
  if(gl.length)m+="\nPart DIGANTI:\n"+gl.join("\n")+"\n";
  else m+="\nCustomer belum menyetujui penggantian part apa pun, jadi tidak ada part yang diganti.\n";
  m+="\nTerima kasih."+(r.sa?"\nSA: "+cap1(r.sa):"");
  return m;
}
function hmRender(){
  var box=$("hm");box.innerHTML="";
  if(role!=="sa"||!cur||!cur.konfirm){box.classList.add("hide");return}
  box.classList.remove("hide");
  var lb=document.createElement("div");lb.className="sub";lb.style.marginBottom="8px";
  lb.textContent="Kirim hasil konfirmasi ke mekanik via WhatsApp";box.appendChild(lb);
  var names=String(cur.mek||"").split(",").map(function(x){return x.trim()}).filter(Boolean);
  var wrap=document.createElement("div");wrap.className="fu-actions";wrap.style.marginTop="0";
  names.forEach(function(n){
    var num=waNum(hpOf(n)),el;
    if(num){el=document.createElement("a");el.href="https://wa.me/"+num+"?text="+encodeURIComponent(hmMsg(n,cur));el.target="_blank";el.rel="noopener"}
    else{el=document.createElement("button");el.type="button";el.onclick=function(){toast("Nomor "+cap1(n)+" belum diisi di Pengaturan > Man Power")}}
    el.className="b";el.innerHTML=ic("chat")+"Hubungi "+esc(cap1(n));
    wrap.appendChild(el);
  });
  if(!names.length){var e=document.createElement("div");e.className="sub";e.textContent="Mekanik tidak tercatat.";wrap.appendChild(e)}
  box.appendChild(wrap);
}
function mpRow(m){
  var r=document.createElement("div");r.className="mp-row";
  var top=document.createElement("div");top.className="mp-top";
  var n=document.createElement("input");n.className="caps nm";n.placeholder="Nama";n.autocomplete="off";n.value=m.n;capsInput(n);
  var x=document.createElement("button");x.type="button";x.className="src-x";x.setAttribute("aria-label","Hapus");x.innerHTML=ic("x");
  x.onclick=function(){r.remove()};
  top.appendChild(n);top.appendChild(x);
  var g=document.createElement("div");g.className="g";
  var sel=document.createElement("select");sel.className="ps";
  var ps=POS.slice();if(ps.indexOf(m.p)<0)ps.push(m.p);
  ps.forEach(function(p){var o=document.createElement("option");o.textContent=p;o.value=p;if(p===m.p)o.selected=true;sel.appendChild(o)});
  var hp=document.createElement("input");hp.className="hpn";hp.type="tel";hp.inputMode="tel";hp.autocomplete="off";hp.placeholder="No. WhatsApp";hp.value=m.hp||"";
  g.appendChild(sel);g.appendChild(hp);
  r.appendChild(top);r.appendChild(g);return r;
}
function stRender(){
  ldMp();var box=$("stList");box.innerHTML="";
  MP.forEach(function(m){box.appendChild(mpRow(m))});
  try{cfRender()}catch(e){console.error(e)}
  try{oplSetRender()}catch(e){console.error(e)}
}
$("stAdd").onclick=function(){
  var r=mpRow({n:"",p:"Mekanik",hp:""});$("stList").appendChild(r);
  r.querySelector(".nm").focus();
};
$("stSave").onclick=function(){
  var out=[],seen={},err="";
  Array.prototype.forEach.call($("stList").children,function(r){
    if(err)return;
    var n=r.querySelector(".nm").value.trim().toUpperCase(),p=r.querySelector(".ps").value,hp=r.querySelector(".hpn").value.trim();
    if(!n){err="Nama tidak boleh kosong";return}
    if(seen[n]){err="Nama ganda: "+n;return}
    if(hp&&waNum(hp).length<9){err="Nomor "+n+" tidak valid";return}
    seen[n]=1;out.push({n:n,p:p,hp:hp});
  });
  if(err){toast(err);return}
  MP=out;MPUPD=Date.now();mpStore();
  mpApply();toast("Man power tersimpan");
  try{sv()}catch(e){}
};
$("stReset").onclick=function(){
  if(!confirm("Kembalikan man power ke data bawaan untuk semua perangkat? Perubahan Anda akan hilang."))return;
  try{localStorage.removeItem("mekhp")}catch(e){}
  MP=MP_DEF.map(function(d){return {n:d.n,p:d.p,hp:d.hp}});MPUPD=Date.now();mpStore();
  mpApply();stRender();toast("Dikembalikan ke bawaan");
  try{sv()}catch(e){}
};

