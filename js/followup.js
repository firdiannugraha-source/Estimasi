/* Menu Follow Up part Pending */
/* ---- Follow Up: part Pending, jatuh tempo 14 hari setelah tanggal estimasi ---- */
var fuFilt=0, FU_DAYS=14;
function fuItems(r){return (r.items||[]).filter(function(it){return it.kp==="Pending"})}
function fuDueDate(r){var d=pYMD(r.tgl);d.setDate(d.getDate()+FU_DAYS);return d}
var FU_MAX_MONTHS=2;
function fuExpireDate(r){var d=fuDueDate(r);d.setMonth(d.getMonth()+FU_MAX_MONTHS);return d}
function fuStatus(r){
  if(r.fuClosed)return 2;                 // selesai
  if(r.fuLast)return 3;                   // sudah di-follow up: disembunyikan dari semua tab, tetap bisa dicari
  var t=fuToday();
  if(fuDueDate(r)>t)return 1;             // akan datang
  return fuExpireDate(r)<=t?4:0;          // 0 = jatuh tempo (maks 2 bulan), 4 = lewat batas 2 bulan (disembunyikan, tetap bisa dicari)
}
function fuRows(){
  return DB.rows.filter(function(r){return r.konfirm&&fuItems(r).length});
}
function fuBadge(){
  var n=!(ADM||USR)?0:fuRows().filter(function(r){return fuStatus(r)===0}).length;
  $("tf").innerHTML=ic("phone")+"Follow Up"+(n?'<span class="fu-badge">'+n+'</span>':"");
}
function waLink(hp,r){
  var d=String(hp||"").replace(/\D/g,"");if(!d)return "";
  if(d.indexOf("0")===0)d="62"+d.slice(1);else if(d.indexOf("62")!==0)d="62"+d;
  var m=waMsg(r);
  return "https://wa.me/"+d+"?text="+encodeURIComponent(m);
}
var fuEd=null;   // nomor customer yang sedang diedit: {id,val}
var fuExp={};
function fuPartsList(wrap,rows,key){
  var LIM=5,open=!!fuExp[key];
  wrap.innerHTML=(open?rows:rows.slice(0,LIM)).join("");
  if(rows.length>LIM){
    var b=document.createElement("button");b.type="button";b.className="fu-more";
    b.textContent=open?"Tampilkan lebih sedikit":"Lihat selengkapnya ("+(rows.length-LIM)+" part lagi)";
    b.onclick=function(){fuExp[key]=!open;fuPartsList(wrap,rows,key)};
    wrap.appendChild(b);
  }
}
function fuRender(){
  if(!(ADM||USR)){var _fi=$("fitems");if(_fi)_fi.innerHTML="";return}
  fuBadge();fuInfoSet();
  var ae=document.activeElement;
  if(ae&&ae.classList&&ae.classList.contains("fu-hp-in"))return;   // jangan ganggu saat sedang mengetik (sinkron otomatis tiap 30 dtk)
  var q=$("fq").value.trim().toUpperCase();
  var list=fuRows().filter(function(r){
    return q?srcMatch(r,q):fuStatus(r)===fuFilt;   // saat mencari: semua status ikut dicari
  }).sort(function(a,b){return fuDueDate(a)-fuDueDate(b)});
  var box=$("fitems");box.innerHTML="";
  if(!list.length){
    box.innerHTML='<div class="c"><div class="sub" style="margin:0">'+(q?"Data tidak ditemukan.":fuFilt===0?"Belum ada part pending yang jatuh tempo follow up.":"Tidak ada follow up yang akan datang.")+'</div></div>';
    return;
  }
  var today=fuToday();
  list.forEach(function(r){
    var due=fuDueDate(r),diff=Math.round((due-today)/864e5);
    var lbl=r.fuClosed?"Selesai":fuStatus(r)===3?"Sudah di-follow up":fuStatus(r)===4?"Lewat batas "+FU_MAX_MONTHS+" bulan":diff<0?"Terlambat "+(-diff)+" hari":diff===0?"Hari ini":"Dalam "+diff+" hari";
    var c=document.createElement("div");c.className="c accent";
    var parts=fuItems(r).map(function(it){
      return '<div class="fu-part"><span>'+esc(it.nama)+'</span><span class="tg ok">'+esc(it.kp)+'</span></div>';
    });
    var hp=String(r.hp||"").trim(), wa=waLink(hp,r);
    c.innerHTML='<div class="fu-top"><div><b>'+esc(r.nopol)+' · '+esc(r.tipe)+(r.thn?' · '+esc(r.thn):'')+'</b></div><span class="tg'+(fuStatus(r)===0?" late":"")+'">'+lbl+'</span></div>'
      +'<div class="fu-meta">'+ic("smartphone")+'No. HP: <span class="fu-hp"></span><br>'+ic("cal")+'Tgl estimasi: <b>'+fmtD(r.tgl)+'</b>'+(r.fuLast?' · Follow up terakhir: <b>'+fmtD(r.fuLast)+'</b>':'')+'<br>'+ic("clock")+'Jadwal follow up: <b>'+fmtD(tYMD(due))+'</b><br>'+ic("user")+'SA: '+esc(r.sa||"-")+' · '+ic("wrench")+''+esc(r.mek)+'</div>'
      +'<div class="fu-parts"></div>';
    fuPartsList(c.querySelector(".fu-parts"),parts,"m"+r.id);
    /* nomor customer: bisa diedit langsung di kartu */
    var hpBox=c.querySelector(".fu-hp");
    function hpView(){
      hpBox.innerHTML='<b>'+(hp?esc(hp):"-")+'</b>';
      var eb=document.createElement("button");eb.type="button";eb.className="fu-edit";
      eb.setAttribute("aria-label","Edit nomor customer");eb.innerHTML=ic("edit")+"Edit";
      eb.onclick=function(){fuEd={id:r.id,val:hp};hpEdit()};
      hpBox.appendChild(eb);
    }
    function hpEdit(){
      hpBox.innerHTML="";
      var inp=document.createElement("input");inp.type="text";inp.className="fu-hp-in";inp.value=fuEd.val;
      inp.setAttribute("inputmode","numeric");inp.setAttribute("placeholder","No. HP");inp.setAttribute("autocomplete","off");
      digitsInput(inp);
      inp.addEventListener("input",function(){fuEd.val=inp.value});
      function simpanHp(){
        var v=inp.value.replace(/\D/g,"");
        if(!v){toast("No. HP tidak boleh kosong");inp.focus();return}
        if(v.length<9){toast("No. HP tidak valid");inp.focus();return}
        if(v!==hp){r.hp=v;sv();toast("Nomor customer diperbarui")}
        fuEd=null;inp.blur();fuRender();
      }
      function batalHp(){fuEd=null;inp.blur();fuRender()}
      inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();simpanHp()}else if(e.key==="Escape")batalHp()});
      var sb=document.createElement("button");sb.type="button";sb.className="b";sb.textContent="Simpan";sb.onclick=simpanHp;
      var cb=document.createElement("button");cb.type="button";cb.className="b o";cb.textContent="Batal";cb.onclick=batalHp;
      hpBox.appendChild(inp);hpBox.appendChild(sb);hpBox.appendChild(cb);
    }
    if(fuEd&&fuEd.id===r.id)hpEdit();else hpView();
    var act=document.createElement("div");act.className="fu-actions";
    if(!r.fuClosed){
      if(hp){var a=document.createElement("a");a.className="b o";a.href="tel:"+hp.replace(/[^\d+]/g,"");a.innerHTML=ic("phone")+"Telepon";act.appendChild(a)}
      if(wa){var w=document.createElement("a");w.className="b o";w.href=wa;w.target="_blank";w.rel="noopener";w.innerHTML=ic("chat")+"WhatsApp";act.appendChild(w)}
      var b1=document.createElement("button");b1.type="button";b1.className="b";b1.innerHTML=ic("check")+"Sudah di-follow up";
      b1.onclick=function(){r.fuLast=tYMD(fuToday());sv();toast("Follow up dicatat. Data disembunyikan (tetap bisa dicari)");fuRender()};
      act.appendChild(b1);
    }else{
      var b3=document.createElement("button");b3.type="button";b3.className="b o";b3.textContent="Buka kembali";
      b3.onclick=function(){r.fuClosed=false;sv();fuRender()};
      act.appendChild(b3);
    }
    c.appendChild(act);box.appendChild(c);
  });
}
[["u0",0],["u1",1]].forEach(function(p){
  $(p[0]).onclick=function(){fuFilt=p[1];[0,1].forEach(function(i){$("u"+i).classList.toggle("on",i===p[1])});fuRender()};
});
$("fq").oninput=fuRender;
$("fr").onclick=function(){ld();fuRender();toast("Dimuat ulang")};
fuBadge();

