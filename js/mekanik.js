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
  $("tipe2").classList.add("hide");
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

