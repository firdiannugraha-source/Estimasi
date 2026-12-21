/* Menu Sparepart & Service Advisor: daftar estimasi, detail, simpan */

var pg=1, PER=10;
function muat(){
  all=DB.rows.slice().reverse();
  var sa=role==="sa";
  var q=$("q").value.trim().toUpperCase();
  var list=all.filter(function(r){
    var ok=sa?(filt===0?(r.done&&!r.konfirm):!!r.konfirm):(filt===1?!!r.done:!r.done);
    return ok&&(!q||(r.nopol+" "+r.tipe).indexOf(q)>-1);
  });
  var box=$("items"); box.innerHTML="";
  if(!list.length){box.innerHTML='<div class="sub">'+(sa&&filt===0?"Belum ada estimasi yang siap dikonfirmasi (menunggu harga dari Sparepart).":"Belum ada data.")+'</div>';return}
  var pages=Math.max(1,Math.ceil(list.length/PER));
  if(pg>pages)pg=pages;
  if(pg<1)pg=1;
  var shown=list.slice((pg-1)*PER,pg*PER);
  shown.forEach(function(r){
    var fin=sa?r.konfirm:r.done;
    var d=document.createElement("div");d.className="it";d.style.alignItems="center";
    d.innerHTML="<div><b>"+esc(r.nopol)+" · "+esc(r.tipe)+"</b><br><small>"+esc(fmtD(r.tgl))+" · "+esc(r.mek)+"</small></div><span class='tg"+(fin?" ok":"")+"'>"+(sa?(r.konfirm?"Terkonfirmasi":"Konfirmasi"):(r.done?"Selesai":"Isi harga"))+"</span>";
    if(sa){
      var tg=d.lastChild,rt=document.createElement("div");rt.className="rt";
      var pb=document.createElement("button");pb.type="button";pb.className="pdf-btn";pb.setAttribute("aria-label","Unduh");pb.innerHTML=ic("dl");
      pb.onclick=function(e){e.stopPropagation();unduhPilih(r)};
      d.removeChild(tg);rt.appendChild(pb);rt.appendChild(tg);d.appendChild(rt);
    }
    if(!sa&&r.done){
      var tg2=d.lastChild,rt2=document.createElement("div");rt2.className="rt";
      var cb=document.createElement("button");cb.type="button";cb.className="pdf-btn";cb.setAttribute("aria-label","Cetak PDF");cb.title="Cetak PDF";cb.innerHTML=ic("print");
      cb.onclick=function(e){e.stopPropagation();cetakPdf(r)};
      d.removeChild(tg2);rt2.appendChild(cb);rt2.appendChild(tg2);d.appendChild(rt2);
    }
    d.dataset.id=r.id;if(cur&&cur.id===r.id&&!$("det").classList.contains("hide"))d.classList.add("sel");
    d.onclick=function(){buka(r)};
    box.appendChild(d);
  });
  if(pages>1){
    var nav=document.createElement("div");
    nav.style.cssText="display:flex;align-items:center;gap:8px;margin-top:6px";
    var bp=document.createElement("button");bp.type="button";bp.className="b o";bp.textContent="\u2190 Sebelumnya";bp.style.cssText="flex:1;width:auto";bp.disabled=pg<=1;if(bp.disabled)bp.style.opacity=".4";
    var bn=document.createElement("button");bn.type="button";bn.className="b o";bn.textContent="Berikutnya \u2192";bn.style.cssText="flex:1;width:auto";bn.disabled=pg>=pages;if(bn.disabled)bn.style.opacity=".4";
    var lb=document.createElement("div");lb.style.cssText="font-size:13px;text-align:center;white-space:nowrap";lb.textContent="Hal "+pg+" / "+pages;
    bp.onclick=function(){pg--;muat();$("lst").scrollIntoView({behavior:"smooth",block:"start"})};
    bn.onclick=function(){pg++;muat();$("lst").scrollIntoView({behavior:"smooth",block:"start"})};
    nav.appendChild(bp);nav.appendChild(lb);nav.appendChild(bn);
    box.appendChild(nav);
  }
}

function markSel(){Array.prototype.forEach.call(document.querySelectorAll("#items .it"),function(e){e.classList.toggle("sel",!!cur&&e.dataset.id===String(cur.id))})}
function hitung(){
  var sa=role==="sa", t=0;
  Array.prototype.forEach.call($("rows").children,function(row){
    var sel=row.querySelector("select");
    if(sa){ if(row.querySelector(".gnt").checked)t+=num(row.dataset.harga); }          /* SA: semua part yang Diganti, ready atau tidak */
    else{ t+=num(row.querySelector("input[inputmode]").value); }                         /* Sparepart: semua harga, ready atau tidak */
  });
  $("tot").textContent="Rp "+rp(t);
  return t;
}

function buka(r){
  cur=r;try{markSel()}catch(e){}
  var sa=role==="sa";
  $("lst").classList.add("hide");$("det").classList.remove("hide");
  $("dh").textContent=r.nopol+" · "+r.tipe;
  $("ds").textContent=fmtD(r.tgl)+" · "+r.mek+(sa?" · Total = part yang Diganti":"");
  $("svh").textContent=sa?"Simpan Konfirmasi":"Simpan";
  $("addp").classList.toggle("hide",sa);
  selD=String(r.mek||"").split(",").map(function(x){return x.trim()}).filter(Boolean);
  $("dmekWrap").classList.toggle("hide",sa);
  if(!sa){
    var dl=MEK.slice();selD.forEach(function(n){if(dl.indexOf(n)<0)dl.push(n)});
    var dbox=$("dmek");dbox.innerHTML="";
    dl.forEach(function(v){
      var b=document.createElement("button");b.type="button";b.textContent=v;
      if(selD.indexOf(v)>-1)b.classList.add("on");
      b.onclick=function(){var i=selD.indexOf(v);i<0?selD.push(v):selD.splice(i,1);b.classList.toggle("on")};
      dbox.appendChild(b);
    });
  }
  $("cetak").classList.toggle("hide",sa||!r.done);   // Sparepart: tombol cetak muncul setelah harga diisi
  var box=$("rows"); box.innerHTML="";
  var items=r.items||r.saran.map(function(s){return {nama:s,st:"",harga:""}});
  items.forEach(function(it){
    var row=document.createElement("div");row.className="hr";
    if(sa){
      row.dataset.nama=it.nama;row.dataset.st=it.st;row.dataset.harga=it.harga||"";
      var kp=it.kp||"";
      var sub=esc(it.st==="Kosong"?"Stok kosong":"Stok ada")+(it.harga?" · Rp "+rp(num(it.harga)):"");
      row.innerHTML="<div><b>"+esc(it.nama)+"</b>"+(it.pn?" <span class='sub' style='margin:0;font-size:12px'>("+esc(it.pn)+")</span>":"")+"<div class='sub' style='margin:0;font-size:12px'>"+sub+"</div></div><label style='display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;cursor:pointer'><input type='checkbox' class='gnt'"+(kp==="Diganti"?" checked":"")+" style='width:22px;height:22px;margin:0'>Ganti</label>";
      row.style.gridTemplateColumns="1fr 96px 80px";   // kolom harga jasa di samping nama part
      var js=document.createElement("input");js.className="jsa";js.setAttribute("inputmode","numeric");js.placeholder="Jasa";js.autocomplete="off";
      js.setAttribute("aria-label","Harga jasa "+it.nama);js.style.cssText="min-width:0;width:100%;text-align:right;font-size:14px";
      js.value=it.jasa?rp(num(it.jasa)):"";
      js.oninput=function(){var d=js.value.replace(/\D/g,"").slice(0,9);js.value=d?rp(Number(d)):""};
      row.insertBefore(js,row.children[1]);
      row.querySelector(".gnt").onchange=hitung;
    }else{
      row.innerHTML="<div style='display:flex;gap:6px;align-items:center'><input class='np caps' placeholder='Nama part' autocomplete='off' autocapitalize='characters' style='text-align:left;flex:1;min-width:0'><input class='pn caps' placeholder='No. part' autocomplete='off' autocapitalize='characters' style='text-align:left;flex:0 0 40%;min-width:0;width:40%;font-size:13px'></div><label style='display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;cursor:pointer'><input type='checkbox' class='stk'"+(it.st==="Ada"?" checked":"")+" style='width:22px;height:22px;margin:0'>Ready</label><input inputmode='numeric' placeholder='Harga' value='"+esc(it.harga)+"'><a href='#' class='rm' style='grid-column:1;justify-self:start;font-size:12px;color:#d91a2a;display:inline-flex;align-items:center;gap:3px'>"+ic("x")+"hapus</a>";
      row.dataset.kp=it.kp||"";row.dataset.jasa=it.jasa||"";
      row.querySelector(".stk").onchange=hitung;
      row.querySelector("input[inputmode]").oninput=hitung;
      row.querySelector(".pn").value=it.pn||"";
      capsInput(row.querySelector(".pn"));
      var npEl=row.querySelector(".np");npEl.value=it.nama||"";capsInput(npEl);
      row.querySelector(".rm").onclick=function(e){e.preventDefault();var nmNow=npEl.value.trim()||it.nama;if(!confirm("Hapus part \""+nmNow+"\" dari estimasi ini?"))return;row.remove();hitung()};
    }
    box.appendChild(row);
  });
  hitung();hmRender();
}

$("addp").onclick=function(){
  var row=document.createElement("div");row.className="hr";
  row.innerHTML="<div style='display:flex;gap:6px;align-items:center'><input class='np caps' placeholder='Nama part tambahan' autocomplete='off' style='text-align:left;flex:1;min-width:0' autocapitalize='characters'><input class='pn caps' placeholder='No. part' autocomplete='off' autocapitalize='characters' style='text-align:left;flex:0 0 40%;min-width:0;width:40%;font-size:13px'></div><label style='display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;cursor:pointer'><input type='checkbox' class='stk' style='width:22px;height:22px;margin:0'>Ready</label><input inputmode='numeric' placeholder='Harga'><a href='#' class='rm' style='grid-column:1;justify-self:start;font-size:12px;color:#d91a2a;display:inline-flex;align-items:center;gap:3px'>"+ic("x")+"hapus</a>";
  row.querySelector(".stk").onchange=hitung;
  row.querySelector("input[inputmode]").oninput=hitung;
  capsInput(row.querySelector(".np"));capsInput(row.querySelector(".pn"));
  row.querySelector(".rm").onclick=function(e){e.preventDefault();row.remove();hitung()};
  $("rows").appendChild(row);row.querySelector(".np").focus();
};
$("cetak").onclick=function(){if(cur)cetakPdf(DB.rows.filter(function(x){return x.id===cur.id})[0]||cur)};
$("back").onclick=function(){$("det").classList.add("hide");$("lst").classList.remove("hide");muat()};
$("f0").onclick=function(){filt=0;pg=1;$("f0").classList.add("on");$("f1").classList.remove("on");muat()};
$("f1").onclick=function(){filt=1;pg=1;$("f1").classList.add("on");$("f0").classList.remove("on");muat()};
$("rf").onclick=function(){ld();muat();toast("Dimuat ulang")};
$("q").oninput=function(){pg=1;muat()};

$("svh").onclick=function(){
  if(!cur)return;
  var live=DB.rows.filter(function(x){return x.id===cur.id})[0];
  if(live)cur=live;else DB.rows.push(cur);
  var rows=Array.prototype.slice.call($("rows").children);
  if(role==="sa"){
    cur.items=cur.items.map(function(it,i){
      it.kp=rows[i].querySelector(".gnt").checked?"Diganti":"Pending";
      var jj=rows[i].querySelector(".jsa"),dj=jj?jj.value.replace(/\D/g,""):"";
      if(dj&&Number(dj)>0)it.jasa=dj;else delete it.jasa;
      return it;
    });
    cur.konfirm=true;cur.total=hitung();sv();
    hmRender();
    toast("Konfirmasi tersimpan");
    setTimeout(function(){$("hm").scrollIntoView({behavior:"smooth",block:"end"})},80);
  }else{
    if(!rows.length){toast("Minimal harus ada 1 part");return}
    if(!selD.length){toast("Pilih mekanik dulu");return}
    for(var j=0;j<rows.length;j++){
      var nm=rows[j].querySelector("input.np");
      if(nm&&!nm.value.trim()){toast("Nama part tidak boleh kosong");return}
    }
    cur.items=rows.map(function(row){
      var nm=row.querySelector("input.np");
      var pnEl=row.querySelector("input.pn");
      var o={nama:nm?nm.value.trim().toUpperCase():row.querySelector(".nm").textContent,pn:pnEl?pnEl.value.trim().toUpperCase():"",kp:row.dataset.kp||"",st:row.querySelector(".stk").checked?"Ada":"Kosong",harga:row.querySelector("input[inputmode]").value};
      if(row.dataset.jasa)o.jasa=row.dataset.jasa;
      return o;
    });
    cur.mek=selD.join(", ");
    $("ds").textContent=fmtD(cur.tgl)+" \u00b7 "+cur.mek;
    cur.done=true;sv();
    toast("Harga tersimpan. Tekan Cetak PDF untuk mencetak");
    $("cetak").classList.remove("hide");   // tetap di halaman ini; tekan Kembali untuk ke daftar
    setTimeout(function(){$("cetak").scrollIntoView({behavior:"smooth",block:"center"})},80);
  }
};

var _svh0=$("svh").onclick;$("svh").onclick=function(){_svh0.apply(this,arguments);try{muat();markSel()}catch(e){}};

