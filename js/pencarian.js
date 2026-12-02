/* Pencarian global (ikon di header) */
/* ---- Pencarian global (ikon di header): tampilkan part belum diganti (Pending) ---- */
function srcNorm(t){return String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
function srcMatch(r,q){
  var t=((r.nopol||"")+" "+(r.tipe||"")+" "+(r.hp||"")).toUpperCase();
  if(t.indexOf(q)>-1)return true;
  var nq=srcNorm(q);
  return !!nq&&srcNorm(t).indexOf(nq)>-1;
}
function srcRender(){
  var q=$("srcQ").value.trim().toUpperCase(), box=$("srcRes");
  box.innerHTML="";
  if(!q){box.innerHTML='<div class="src-note">Ketik nopol, tipe, atau No. HP untuk melihat part yang belum diganti.</div>';return}
  var hits=DB.rows.filter(function(r){return srcMatch(r,q)}).reverse();
  if(!hits.length){box.innerHTML='<div class="src-note">Data tidak ditemukan.</div>';return}
  var MAX=20;
  hits.slice(0,MAX).forEach(function(r){
    var items=fuItems(r);
    var pend=items.filter(function(it){return it.kp==="Pending"});
    var st=fuStatus(r), tag, cls="";
    if(!r.konfirm)tag="Belum dikonfirmasi SA";
    else if(r.fuClosed){tag="Selesai";cls=" ok"}
    else if(!items.length){tag="Semua diganti";cls=" ok"}
    else if(st===0){tag="Jatuh tempo follow up";cls=" late"}
    else if(st===3)tag="Sudah di-follow up";
    else if(st===4)tag="Lewat batas follow up";
    else tag="Follow up "+fmtD(tYMD(fuDueDate(r)));
    var row=function(it){return '<div class="fu-part"><span>'+esc(it.nama)+'</span></div>'};
    var body="",pendRows=null;
    if(!r.konfirm)body='<div class="src-note" style="margin:0">Menunggu harga dari Sparepart / konfirmasi SA.</div>';
    else if(r.fuClosed)body='<div class="src-note" style="margin:0">Follow up sudah ditandai selesai (part terpasang).</div>';
    else if(!items.length)body='<div class="src-note" style="margin:0">Tidak ada part pending. Semua part sudah diganti.</div>';
    else{
      if(pend.length){body+='<div class="src-h">Belum diganti (Pending)</div><div class="src-list"></div>';pendRows=pend.map(row)}
    }
    var c=document.createElement("div");c.className="c accent";
    c.innerHTML='<div class="fu-top"><div><b>'+esc(r.nopol)+' · '+esc(r.tipe||"-")+(r.thn?' · '+esc(r.thn):'')+'</b></div><span class="tg'+cls+'">'+esc(tag)+'</span></div>'
      +'<div class="fu-meta">'+ic("smartphone")+'No. HP: <b>'+(r.hp?esc(r.hp):"-")+'</b><br>'+ic("cal")+'Tgl estimasi: <b>'+fmtD(r.tgl)+'</b>'+(r.fuLast?' · Follow up terakhir: <b>'+fmtD(r.fuLast)+'</b>':'')+'<br>'+ic("user")+'SA: '+esc(r.sa||"-")+'</div>'
      +'<div class="fu-parts">'+body+'</div>';
    if(pendRows)fuPartsList(c.querySelector(".src-list"),pendRows,"s"+r.id);
    box.appendChild(c);
  });
  if(hits.length>MAX){var n=document.createElement("div");n.className="src-note";n.textContent="Menampilkan "+MAX+" dari "+hits.length+" data. Persempit pencarian untuk hasil lebih spesifik.";box.appendChild(n)}
}
function srcOpen(){$("srcSheet").classList.remove("hide");document.body.style.overflow="hidden";$("srcQ").value="";srcRender();setTimeout(function(){$("srcQ").focus()},50)}
function srcClose(){$("srcSheet").classList.add("hide");document.body.style.overflow=""}
$("srcBtn").onclick=srcOpen;
$("srcX").onclick=srcClose;
$("srcQ").oninput=srcRender;
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("srcSheet").classList.contains("hide"))srcClose()});

