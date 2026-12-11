/* Menu Mekanik: form input estimasi dan saran part */

$("add").onclick=addSaran;
for(var i=0;i<3;i++)addSaran();
chips($("mek"),MEK,true); chips($("sa"),SA,false);
$("tgl").value=tYMD(new Date());

function capsInput(el){el.addEventListener("input",function(){var a=el.selectionStart,b=el.selectionEnd,u=el.value.toUpperCase();if(u!==el.value){el.value=u;try{el.setSelectionRange(a,b)}catch(e){}}})}
function digitsInput(el){el.addEventListener("input",function(){var v=el.value.replace(/\D/g,"");if(v!==el.value)el.value=v})}
capsInput($("nopol"));capsInput($("tipe2"));digitsInput($("hp"));digitsInput($("thn"));
$("tipe").onchange=function(){var o=$("tipe").value==="LAINNYA";$("tipe2").classList.toggle("hide",!o);if(o)$("tipe2").focus()};
function salah(el,msg){toast(msg);if(el)el.focus()}

/* Isi otomatis No. HP, tipe, dan tahun bila nopol sudah ada di database.
   Hasil isian otomatis tetap bisa diedit; kolom yang sudah diedit tidak ditimpa lagi. */
var veh={key:"",auto:{},dirty:{}};
function vehNorm(t){return String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
function vehCari(key){
  var hit=null;
  (DB.rows||[]).forEach(function(r){
    if(vehNorm(r.nopol)!==key)return;
    if(!r.hp&&!r.tipe&&!r.thn)return;
    if(!hit||Number(r.id)>=Number(hit.id))hit=r;
  });
  return hit;
}
function vehTipeVal(){return $("tipe").value==="LAINNYA"?$("tipe2").value.trim().toUpperCase():$("tipe").value}
function vehSetTipe(v){
  var sel=$("tipe"),t2=$("tipe2");
  sel.value=v;
  if(v&&sel.value===v){t2.value="";t2.classList.add("hide")}
  else if(v){sel.value="LAINNYA";t2.value=v;t2.classList.remove("hide")}
  else{sel.value="";t2.value="";t2.classList.add("hide")}
}
function vehReset(){veh={key:"",auto:{},dirty:{}}}
function vehIsi(){
  var key=vehNorm($("nopol").value);
  if(key===veh.key)return;
  /* nopol berubah: kosongkan isian otomatis sebelumnya yang belum diedit */
  if(veh.key){
    if(veh.auto.hp&&!veh.dirty.hp&&$("hp").value===veh.auto.hp)$("hp").value="";
    if(veh.auto.thn&&!veh.dirty.thn&&$("thn").value===veh.auto.thn)$("thn").value="";
    if(veh.auto.tipe!==undefined&&!veh.dirty.tipe&&vehTipeVal()===veh.auto.tipe)vehSetTipe("");
  }
  vehReset();veh.key=key;
  var r=key.length>=3?vehCari(key):null;
  if(!r)return;
  var n=0;
  if(r.hp&&!$("hp").value.trim()){$("hp").value=String(r.hp);veh.auto.hp=String(r.hp);n++}
  if(r.thn&&!$("thn").value.trim()){$("thn").value=String(r.thn);veh.auto.thn=String(r.thn);n++}
  if(r.tipe&&!vehTipeVal()){vehSetTipe(String(r.tipe).toUpperCase());veh.auto.tipe=vehTipeVal();n++}
  if(n)toast("Data kendaraan ditemukan, bisa diedit");
}
$("nopol").addEventListener("input",vehIsi);
$("nopol").addEventListener("change",vehIsi);
$("hp").addEventListener("input",function(){veh.dirty.hp=true});
$("thn").addEventListener("input",function(){veh.dirty.thn=true});
$("tipe").addEventListener("change",function(){veh.dirty.tipe=true});
$("tipe2").addEventListener("input",function(){veh.dirty.tipe=true});

$("simpan").onclick=function(){
  if(this.disabled)return;
  var np=$("nopol").value.trim().toUpperCase(), hp=$("hp").value.trim(), thn=$("thn").value.trim();
  var tp=$("tipe").value==="LAINNYA"?$("tipe2").value.trim().toUpperCase():$("tipe").value;
  var s=Array.prototype.map.call($("sr").querySelectorAll("input"),function(i){return i.value.trim().toUpperCase()}).filter(Boolean);
  var yMax=new Date().getFullYear()+1;
  if(!selM.length){toast("Pilih mekanik dulu");return}
  if(!np){salah($("nopol"),"Nomor polisi wajib diisi");return}
  if(!hp){salah($("hp"),"No. HP wajib diisi");return}
  if(!/^\d+$/.test(hp)){salah($("hp"),"No. HP harus berupa angka");return}
  if($("tipe").value==="LAINNYA"&&!tp){salah($("tipe2"),"Tulis tipe kendaraan");return}
  if(!thn){salah($("thn"),"Tahun wajib diisi");return}
  if(!/^\d{4}$/.test(thn)||+thn<1970||+thn>yMax){salah($("thn"),"Tahun harus 4 angka (1970-"+yMax+")");return}
  if(!s.length){toast("Isi minimal 1 saran part");return}
  var btnKirim=$("simpan");btnKirim.disabled=true;setTimeout(function(){btnKirim.disabled=false},1500);
  DB.rows.push({id:Date.now(),tgl:$("tgl").value,mek:selM.join(", "),sa:selSA,nopol:np,hp:hp,tipe:tp,thn:thn,saran:s});
  sv(); toast("Terkirim!");
  ["nopol","hp","tipe","tipe2","thn"].forEach(function(i){$(i).value=""});
  $("tipe2").classList.add("hide");vehReset();
  $("sr").innerHTML="";for(var k=0;k<3;k++)addSaran();
};

function applyRole(){
  var sa=role==="sa";
  $("vt").innerHTML=sa?ic("user")+"Service Advisor · Konfirmasi ke Customer":ic("box")+"Sparepart · Isi Harga & Stok";
  filt=0;pg=1;
  $("f0").classList.add("on");$("f1").classList.remove("on");
  $("f0").textContent=sa?"Siap dikonfirmasi":"Belum diisi";
  $("f1").textContent=sa?"Sudah dikonfirmasi":"Sudah diisi";
}

