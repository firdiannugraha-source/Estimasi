/* Menu Laporan Penjualan OPL (+ pengaturan jenis OPL, PDF, sinkron Sheet) */
/* ---- Laporan Penjualan OPL (Engine Purchaging dan OPL lain). Stok dihitung per jenis OPL, tanpa kode/nama barang. Data tersimpan di perangkat ini ---- */
var OPL={cats:[{id:"c1",n:"ENGINE PURCHAGING",ins:0,awal:0,sat:"pcs"}],masuk:[{id:"seed128",cat:"c1",tgl:"2026-10-30",qty:128,ket:"STOK AWAL"}],jual:[],aktual:[],seeded:1,del:{},syn:{},synced:0};
function oplLd(){
  try{
    var x=JSON.parse(localStorage.getItem("oplDB")||"null");
    if(x&&x.cats&&x.cats.length){
      x.masuk=x.masuk||[];x.jual=x.jual||[];x.aktual=x.aktual||[];x.del=x.del||{};x.syn=x.syn||{};
      var its=x.items||[];
      x.cats.forEach(function(c){
        if(c.n==="ENGINE PURCHASING")c.n="ENGINE PURCHAGING";
        if(c.awal===undefined){   /* data versi lama (per barang): jumlahkan jadi per OPL */
          var mine=its.filter(function(i){return i.cat===c.id});
          c.awal=mine.reduce(function(a,i){return a+(+i.awal||0)},0);
          c.ins=0;mine.forEach(function(i){if(!c.ins&&i.ins)c.ins=i.ins});
        }
      });
      if(!x.seeded){   /* stok awal Engine Purchaging 128, masuk 30 Oktober 2026 (sekali saja) */
        x.seeded=1;
        var ep=x.cats.filter(function(c){return c.n==="ENGINE PURCHAGING"})[0];
        if(ep){
          if(oplQ(ep.awal)===128)ep.awal=0;
          if(!x.masuk.some(function(m){return m.cat===ep.id&&m.tgl==="2026-10-30"&&m.qty===128}))x.masuk.push({id:"seed128",cat:ep.id,tgl:"2026-10-30",qty:128,ket:"STOK AWAL"});
        }
      }
      delete x.items;OPL=x;
    }
  }catch(e){}
}
function oplSv(noSync){try{localStorage.setItem("oplDB",JSON.stringify(OPL))}catch(e){toast("Gagal menyimpan data OPL")}if(!noSync)oplSyncSoon()}
oplLd();
var oplS={cat:"",tab:"jual",tglJ:"",tglM:"",tglA:"",bln:"",tglV:"",pdfAkt:true,pdfIns:true};
function oplId(){return "o"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function oplQ(v){var n=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(n)?Math.round(n*100)/100:0}
function oplFq(n){return String(Math.round(n*100)/100).replace(".",",")}
function oplCat(id){id=id||oplS.cat;for(var i=0;i<OPL.cats.length;i++)if(OPL.cats[i].id===id)return OPL.cats[i];return null}
function oplSat(id){var c=oplCat(id);return (c&&c.sat)||"pcs"}
function oplCatName(){var c=oplCat();return c?c.n:""}
/* stok per OPL: lim = batas tanggal (kosong = semua), incl = tanggal lim ikut dihitung */
function oplStock(id,lim,incl){
  var c=oplCat(id),s=c?oplQ(c.awal):0;
  function ok(t){return !lim||(incl?t<=lim:t<lim)}
  OPL.masuk.forEach(function(m){if(m.cat===id&&ok(m.tgl))s+=m.qty});
  OPL.jual.forEach(function(j){if(j.cat===id&&ok(j.tgl))s-=j.qty});
  return Math.round(s*100)/100;
}
function oplAvail(id,tg){return Math.min(oplStock(id,tg,true),oplStock(id,"",true))}
function oplTbl(head,rows,foot){
  return '<div class="db-wrap"><table class="db-t"><thead><tr>'+head.map(function(x){return '<th>'+x+'</th>'}).join("")+'</tr></thead><tbody>'+rows.join("")+(foot||"")+'</tbody></table></div>';
}
function oplDelBtn(id){return '<td class="nw"><button type="button" class="b o opl-act" data-del="'+esc(id)+'">Hapus</button></td>'}
function oplDl(blob,fn){
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fn;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);document.body.removeChild(a)},500);
}
function oplCsv(fn,rows){
  var csv="\uFEFF"+rows.map(function(r){return r.map(lpCsvCell).join(";")}).join("\r\n");
  oplDl(new Blob([csv],{type:"text/csv;charset=utf-8"}),fn);
  toast("CSV diunduh");
}
function oplSlug(){return oplCatName().toLowerCase().replace(/[^a-z0-9]+/g,"-")}

function oplOpen(){
  var t=tYMD(new Date());
  oplS.tglJ=t;oplS.tglM=t;oplS.tglA=t;oplS.tglV=t;oplS.bln=t.slice(0,7);
  oplRender();oplInd();oplSync();
}
function oplRender(){
  if(!oplCat())oplS.cat=OPL.cats[0].id;
  var cats=$("oplCat"),tabs=$("oplTabs");
  cats.innerHTML=OPL.cats.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===oplS.cat?' selected':'')+'>'+esc(c.n)+'</option>'}).join("");
  cats.onchange=function(){oplS.cat=this.value;oplRender()};
  tabs.innerHTML="";
  [["jual","Input Penjualan"],["masuk","Barang Masuk"],["aktual","Stock Aktual"],["bulanan","Stock"]].forEach(function(t){
    var b=document.createElement("button");b.type="button";b.textContent=t[1];
    if(oplS.tab===t[0])b.className="on";
    b.onclick=function(){oplS.tab=t[0];oplRender()};
    tabs.appendChild(b);
  });
  ({jual:oplTabJual,masuk:oplTabMasuk,aktual:oplTabAktual,bulanan:oplTabBulanan})[oplS.tab]($("oplMain"));
}

/* ---- Tab: Penjualan Hari Ini ---- */
function oplTabJual(m){
  var today=tYMD(new Date()),c=oplCat();
  if(!oplS.tglJ)oplS.tglJ=today;
  var h='<div class="c accent"><div class="section-title">'+ic("cal")+' Input Penjualan \u00b7 '+esc(c.n)+'</div>'
   +'<label>Tanggal</label><input id="oJTgl" type="date" value="'+esc(oplS.tglJ)+'">'
   +'<label>Jumlah terjual</label><input id="oJQty" inputmode="decimal" placeholder="0" autocomplete="off">'
   +'<div class="sub" id="oJInfo" style="margin:8px 0 0"></div>'
   +'<button class="b" id="oJSave" type="button" style="margin-top:12px">Simpan Penjualan</button></div>';
  if(!oplS.tglV)oplS.tglV=today;
  var tot_by={},tglList=[today];
  OPL.jual.forEach(function(j){
    if(j.cat!==oplS.cat)return;
    tot_by[j.tgl]=(tot_by[j.tgl]||0)+j.qty;
    if(tglList.indexOf(j.tgl)<0)tglList.push(j.tgl);
  });
  if(tglList.indexOf(oplS.tglV)<0)tglList.push(oplS.tglV);
  tglList.sort().reverse();
  var viewOpts=tglList.map(function(t){
    return '<option value="'+esc(t)+'"'+(t===oplS.tglV?' selected':'')+'>'+esc(fmtD(t))+(t===today?' (hari ini)':'')+(tot_by[t]?' \u00b7 '+oplFq(tot_by[t])+' '+esc(oplSat()):'')+'</option>';
  }).join("");
  var list=OPL.jual.filter(function(j){return j.cat===oplS.cat&&j.tgl===oplS.tglV});
  var tq=0,tot=0,rows=list.map(function(j,n){
    var sub=Math.round(j.qty*(j.ins||0));tq+=j.qty;tot+=sub;
    return '<tr><td class="nw">'+(n+1)+'</td><td class="nw">'+oplFq(j.qty)+'</td><td class="nw">Rp '+rp(j.ins||0)+'</td><td class="nw">Rp '+rp(sub)+'</td>'+oplDelBtn(j.id)+'</tr>';
  });
  h+='<div class="c accent"><div class="section-title">'+ic("clip")+' '+(oplS.tglV===today?'Data Penjualan Hari Ini':'Data Penjualan '+esc(fmtD(oplS.tglV)))+'</div>'
   +'<label>Lihat tanggal</label><select id="oJView">'+viewOpts+'</select><div style="margin-top:12px">';
  if(!list.length)h+='<div class="sub" style="margin:0">Belum ada penjualan di tanggal ini.</div>';
  else h+=oplTbl(["No","Jumlah ("+esc(oplSat())+")","Insentif/"+esc(oplSat()),"Insentif",""],rows,'<tr><td class="nw"><b>TOTAL</b></td><td class="nw"><b>'+oplFq(tq)+'</b></td><td></td><td class="nw"><b>Rp '+rp(tot)+'</b></td><td></td></tr>');
  h+='</div></div>';
  m.innerHTML=h;
  function info(){$("oJInfo").textContent="Stok tersedia: "+oplFq(oplAvail(oplS.cat,$("oJTgl").value||oplS.tglJ))+" "+oplSat()+" \u00b7 Insentif Rp "+rp(c.ins||0)+" per "+oplSat()}
  info();
  $("oJTgl").onchange=function(){oplS.tglJ=this.value||today;oplRender()};
  $("oJView").onchange=function(){oplS.tglV=this.value||today;oplRender()};
  $("oJSave").onclick=function(){
    var q=oplQ($("oJQty").value),tg=$("oJTgl").value;
    if(!tg){toast("Isi tanggal");return}
    if(q<=0){toast("Isi jumlah terjual");return}
    var av=oplAvail(oplS.cat,tg);
    if(q>av){toast("Stok tidak cukup. Tersedia "+oplFq(av)+" "+oplSat());return}
    OPL.jual.push({id:oplId(),cat:oplS.cat,tgl:tg,qty:q,ins:c.ins||0,by:ADM||USR});
    oplSv();oplS.tglJ=tg;oplS.tglV=tg;toast("Penjualan tersimpan");oplRender();
  };
  Array.prototype.forEach.call(m.querySelectorAll("[data-del]"),function(b){
    b.onclick=function(){
      if(!confirm("Hapus data penjualan ini?"))return;
      var id=b.getAttribute("data-del");
      OPL.jual=OPL.jual.filter(function(j){return j.id!==id});
      oplTomb("jual:"+id);oplSv();toast("Penjualan dihapus");oplRender();
    };
  });
}

/* ---- Tab: Barang Masuk ---- */
function oplTabMasuk(m){
  var today=tYMD(new Date());
  if(!oplS.tglM)oplS.tglM=today;
  var h='<div class="c accent"><div class="section-title">'+ic("dl")+' Input Barang Masuk \u00b7 '+esc(oplCatName())+'</div>'
   +'<label>Tanggal masuk</label><input id="oMTgl" type="date" value="'+esc(oplS.tglM)+'">'
   +'<label>Jumlah masuk</label><input id="oMQty" inputmode="decimal" placeholder="0" autocomplete="off">'
   +'<label>Keterangan (opsional)</label><input id="oMKet" class="caps" placeholder="Supplier / No. surat jalan / No. PO" autocomplete="off">'
   +'<button class="b" id="oMSave" type="button" style="margin-top:12px">Simpan Barang Masuk</button></div>';
  var bln=oplS.tglM.slice(0,7);
  var list=OPL.masuk.filter(function(x){return x.cat===oplS.cat&&x.tgl.slice(0,7)===bln}).sort(function(a,b){return a.tgl<b.tgl?1:a.tgl>b.tgl?-1:0});
  var tq=0,rows=list.map(function(x){
    tq+=x.qty;
    return '<tr><td class="nw">'+esc(fmtD(x.tgl))+'</td><td class="nw">'+oplFq(x.qty)+'</td><td>'+esc(x.ket||"-")+'</td>'+oplDelBtn(x.id)+'</tr>';
  });
  h+='<div class="c accent"><div class="section-title">'+ic("clip")+' Barang Masuk '+esc(lpMonthName(bln))+'</div>';
  if(!list.length)h+='<div class="sub" style="margin:0">Belum ada barang masuk di bulan ini.</div>';
  else h+=oplTbl(["Tanggal","Jumlah","Ket",""],rows,'<tr><td class="nw"><b>TOTAL</b></td><td class="nw"><b>'+oplFq(tq)+'</b></td><td colspan="2"></td></tr>');
  h+='</div>';
  m.innerHTML=h;
  capsInput($("oMKet"));
  $("oMTgl").onchange=function(){oplS.tglM=this.value||today;oplRender()};
  $("oMSave").onclick=function(){
    var q=oplQ($("oMQty").value),tg=$("oMTgl").value;
    if(!tg){toast("Isi tanggal");return}
    if(q<=0){toast("Isi jumlah barang masuk");return}
    OPL.masuk.push({id:oplId(),cat:oplS.cat,tgl:tg,qty:q,ket:$("oMKet").value.trim(),by:ADM||USR});
    oplSv();oplS.tglM=tg;toast("Barang masuk tersimpan");oplRender();
  };
  Array.prototype.forEach.call(m.querySelectorAll("[data-del]"),function(b){
    b.onclick=function(){
      var id=b.getAttribute("data-del"),x=null;
      OPL.masuk.forEach(function(r){if(r.id===id)x=r});
      if(!x)return;
      if(!confirm("Hapus data barang masuk ini?"))return;
      OPL.masuk=OPL.masuk.filter(function(r){return r.id!==id});
      if(oplStock(x.cat,"",true)<0){OPL.masuk.push(x);toast("Tidak bisa dihapus: stok akan minus");return}
      oplTomb("masuk:"+id);oplSv();toast("Barang masuk dihapus");oplRender();
    };
  });
}

/* ---- Tab: Stock Aktual (hasil hitung fisik, diinput manual per 3 hari) ---- */
function oplTabAktual(m){
  var today=tYMD(new Date());
  if(!oplS.tglA)oplS.tglA=today;
  var h='<div class="c accent"><div class="section-title">'+ic("edit")+' Input Stock Aktual \u00b7 '+esc(oplCatName())+'</div>'
   +'<label>Tanggal</label><input id="oATgl" type="date" value="'+esc(oplS.tglA)+'">'
   +'<label>Stock aktual (hasil hitung)</label><input id="oAQty" inputmode="decimal" placeholder="0" autocomplete="off">'
   +'<div class="sub" id="oAInfo" style="margin:8px 0 0"></div>'
   +'<button class="b" id="oASave" type="button" style="margin-top:12px">Simpan Stock Aktual</button></div>';
  var list=OPL.aktual.filter(function(x){return x.cat===oplS.cat}).sort(function(a,b){return a.tgl<b.tgl?1:a.tgl>b.tgl?-1:0});
  var rows=list.map(function(x){
    var sis=oplStock(x.cat,x.tgl,true),sel=Math.round((x.qty-sis)*100)/100;
    return '<tr><td class="nw">'+esc(fmtD(x.tgl))+'</td><td class="nw"><b>'+oplFq(x.qty)+'</b></td><td class="nw">'+oplFq(sis)+'</td><td class="nw"'+(sel?' style="color:var(--ac);font-weight:800"':'')+'>'+(sel>0?'+':'')+oplFq(sel)+'</td>'+oplDelBtn(x.id)+'</tr>';
  });
  h+='<div class="c accent"><div class="section-title">'+ic("clip")+' Riwayat Stock Aktual</div>';
  if(!list.length)h+='<div class="sub" style="margin:0">Belum ada input stock aktual.</div>';
  else h+=oplTbl(["Tanggal","Stock aktual","Stok sistem","Selisih",""],rows)+'<div class="sub" style="margin:8px 0 0">Stok sistem = stok awal + barang masuk \u2212 penjualan sampai tanggal itu. Selisih = stock aktual \u2212 stok sistem.</div>'
    +'<button class="b" id="oAkCsv" type="button" style="margin-top:12px">Download CSV</button>';
  h+='</div>';
  m.innerHTML=h;
  function info(){
    var tg=$("oATgl").value||today;
    $("oAInfo").textContent="Stok sistem per "+fmtD(tg)+": "+oplFq(oplStock(oplS.cat,tg,true))+" "+oplSat();
  }
  info();
  $("oATgl").onchange=function(){oplS.tglA=this.value||today;oplRender()};
  $("oASave").onclick=function(){
    var raw=String($("oAQty").value).trim(),q=oplQ(raw),tg=$("oATgl").value;
    if(!tg){toast("Isi tanggal");return}
    if(!raw||q<0){toast("Isi stock aktual (boleh 0)");return}
    var ex=null;OPL.aktual.forEach(function(x){if(x.cat===oplS.cat&&x.tgl===tg)ex=x});
    if(ex){ex.qty=q;ex.by=ADM||USR}
    else OPL.aktual.push({id:oplId(),cat:oplS.cat,tgl:tg,qty:q,by:ADM||USR});
    oplSv();oplS.tglA=tg;toast(ex?"Stock aktual tanggal ini diperbarui":"Stock aktual tersimpan");oplRender();
  };
  Array.prototype.forEach.call(m.querySelectorAll("[data-del]"),function(b){
    b.onclick=function(){
      if(!confirm("Hapus data stock aktual ini?"))return;
      var id=b.getAttribute("data-del");
      OPL.aktual=OPL.aktual.filter(function(x){return x.id!==id});
      oplTomb("aktual:"+id);oplSv();toast("Stock aktual dihapus");oplRender();
    };
  });
  var cv=$("oAkCsv");
  if(cv)cv.onclick=function(){
    var rs=[["Tanggal","Stock aktual","Stok sistem","Selisih"]];
    list.forEach(function(x){var sis=oplStock(x.cat,x.tgl,true);rs.push([fmtD(x.tgl),oplFq(x.qty),oplFq(sis),oplFq(Math.round((x.qty-sis)*100)/100)])});
    oplCsv("stock-aktual-"+oplSlug()+".csv",rs);
  };
}

/* ---- Tab: Stock (laporan bulanan: terjual, stok bulanan, stock aktual) ---- */
function oplBlnData(bln){
  return OPL.cats.map(function(c){
    var aw=oplStock(c.id,bln+"-01",false),ms=0,jl=0,ins=0,days={};
    var mdays={};
    OPL.masuk.forEach(function(x){
      if(x.cat===c.id&&x.tgl.slice(0,7)===bln){ms+=x.qty;var md=mdays[x.tgl]||(mdays[x.tgl]={tgl:x.tgl,qty:0});md.qty+=x.qty}
    });
    var mdl=Object.keys(mdays).sort().map(function(k){return {tgl:k,qty:Math.round(mdays[k].qty*100)/100}});
    OPL.jual.forEach(function(x){
      if(x.cat===c.id&&x.tgl.slice(0,7)===bln){
        var v=x.qty*(x.ins||0);jl+=x.qty;ins+=v;
        var d=days[x.tgl]||(days[x.tgl]={tgl:x.tgl,qty:0,ins:0});d.qty+=x.qty;d.ins+=v;
      }
    });
    var dl=Object.keys(days).sort().map(function(k){var d=days[k];return {tgl:d.tgl,qty:Math.round(d.qty*100)/100,ins:Math.round(d.ins)}});
    var akl=OPL.aktual.filter(function(x){return x.cat===c.id&&x.tgl.slice(0,7)===bln}).sort(function(a,b){return a.tgl<b.tgl?-1:a.tgl>b.tgl?1:0});
    ms=Math.round(ms*100)/100;jl=Math.round(jl*100)/100;
    return {c:c,aw:aw,ms:ms,jl:jl,ak:Math.round((aw+ms-jl)*100)/100,ins:Math.round(ins),days:dl,mdl:mdl,akl:akl,akLast:akl.length?akl[akl.length-1]:null};
  });
}
function oplDM(t){return t.slice(8)+"/"+t.slice(5,7)}
function oplAkTxt(x){return x.akLast?oplFq(x.akLast.qty)+" ("+oplDM(x.akLast.tgl)+")":"-"}
function oplTabBulanan(m){
  if(!oplS.bln)oplS.bln=tYMD(new Date()).slice(0,7);
  if(oplS.pdfAkt===undefined)oplS.pdfAkt=true;
  if(oplS.pdfIns===undefined)oplS.pdfIns=true;
  var bln=oplS.bln,d=oplBlnData(bln),tot=0;
  var rows=d.map(function(x){
    tot+=x.ins;
    return '<tr><td><b>'+esc(x.c.n)+'</b></td><td class="nw">'+oplFq(x.aw)+'</td><td class="nw">'+oplFq(x.ms)+'</td><td class="nw">'+oplFq(x.jl)+'</td><td class="nw"><b>'+oplFq(x.ak)+'</b></td><td class="nw">'+esc(oplAkTxt(x))+'</td><td class="nw">Rp '+rp(x.ins)+'</td></tr>';
  });
  var sel=d.filter(function(x){return x.c.id===oplS.cat})[0];
  var h='<div class="c accent"><div class="section-title">'+ic("cal")+' Stock Bulanan</div>'
   +'<label>Bulan</label><input id="oBBln" type="month" value="'+esc(bln)+'">'
   +'<div style="margin-top:12px">'+oplTbl(["OPL","Stok awal","Masuk","Terjual","Stok akhir","Stock aktual","Insentif"],rows,'<tr><td colspan="6"><b>TOTAL INSENTIF '+esc(lpMonthName(bln).toUpperCase())+'</b></td><td class="nw"><b>Rp '+rp(tot)+'</b></td></tr>')+'</div>'
   +'<div class="sub" style="margin:8px 0 0">Stok akhir = stok awal + masuk \u2212 terjual. Stock aktual = hasil hitung fisik terakhir di bulan itu (tanggal dalam kurung). Insentif = jumlah terjual \u00d7 insentif per satuan (pcs).</div></div>';
  var drows=sel.days.map(function(x){return '<tr><td class="nw">'+esc(fmtD(x.tgl))+'</td><td class="nw">'+oplFq(x.qty)+'</td><td class="nw">Rp '+rp(x.ins)+'</td></tr>'});
  h+='<div class="c accent"><div class="section-title">'+ic("clip")+' Terjual per Tanggal \u00b7 '+esc(sel.c.n)+'</div>';
  if(!sel.days.length)h+='<div class="sub" style="margin:0">Belum ada penjualan di '+esc(lpMonthName(bln))+'.</div>';
  else h+=oplTbl(["Tanggal","Terjual","Insentif"],drows,'<tr><td class="nw"><b>TOTAL</b></td><td class="nw"><b>'+oplFq(sel.jl)+'</b></td><td class="nw"><b>Rp '+rp(sel.ins)+'</b></td></tr>');
  h+='</div>';
  h+='<div class="c accent"><div class="section-title">'+ic("dl")+' Download Laporan</div>'
   +'<label style="display:flex;align-items:center;gap:10px;margin:0 0 12px;text-transform:none;letter-spacing:0;font-size:14px;font-weight:600"><input type="checkbox" id="oBAkt" style="width:20px;height:20px;margin:0;flex:none"'+(oplS.pdfAkt?' checked':'')+'> Tampilkan Stock Aktual di PDF</label>'
   +'<label style="display:flex;align-items:center;gap:10px;margin:0 0 12px;text-transform:none;letter-spacing:0;font-size:14px;font-weight:600"><input type="checkbox" id="oBIns" style="width:20px;height:20px;margin:0;flex:none"'+(oplS.pdfIns?' checked':'')+'> Tampilkan Insentif di PDF</label>'
   +'<button class="b" id="oBPdf" type="button">Download PDF \u00b7 '+esc(lpMonthName(bln))+'</button>'
   +'<button class="b o" id="oBCsv" type="button" style="margin-top:8px">Download CSV</button></div>';
  m.innerHTML=h;
  $("oBBln").onchange=function(){oplS.bln=this.value||tYMD(new Date()).slice(0,7);oplRender()};
  $("oBAkt").onchange=function(){oplS.pdfAkt=this.checked};
  $("oBIns").onchange=function(){oplS.pdfIns=this.checked};
  $("oBPdf").onclick=function(){
    try{oplDl(oplPdfReport(bln,$("oBAkt").checked,$("oBIns").checked),"laporan-opl-"+bln+".pdf");toast("PDF diunduh")}
    catch(e){try{console.error(e)}catch(x){}toast("Gagal membuat PDF")}
  };
  $("oBCsv").onclick=function(){
    var rs=[["OPL","Stok awal","Masuk","Terjual","Stok akhir","Stock aktual terakhir","Tanggal aktual","Insentif (Rp)"]];
    d.forEach(function(x){rs.push([x.c.n,oplFq(x.aw),oplFq(x.ms),oplFq(x.jl),oplFq(x.ak),x.akLast?oplFq(x.akLast.qty):"",x.akLast?fmtD(x.akLast.tgl):"",x.ins])});
    rs.push(["TOTAL","","","","","","",tot]);
    oplCsv("stock-"+bln+".csv",rs);
  };
}

/* ---- PDF laporan bulanan (ditulis langsung, tanpa library, jadi jalan juga saat offline) ---- */
var OPL_W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function oplPdfDoc(){
  var W=595,H=842,pages=[],cur=null,d={};
  d.add=function(){cur=[];pages.push(cur)};
  d.tw=function(s,sz,b){
    var w=0;
    for(var i=0;i<s.length;i++){
      var c=s.charCodeAt(i),x=(c>=32&&c<=126)?OPL_W[c-32]:556;
      if(b&&!(c>=48&&c<=57)&&c!==44&&c!==46&&c!==32)x*=1.08;
      w+=x;
    }
    return w*sz/1000;
  };
  function esc2(s){return String(s).replace(/[^\x20-\x7E\xA0-\xFF]/g,"?").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")}
  function col(c){return (c[0]/255).toFixed(3)+" "+(c[1]/255).toFixed(3)+" "+(c[2]/255).toFixed(3)}
  d.text=function(x,y,s,sz,b,al,c){
    s=String(s);var w=d.tw(s,sz,b);
    if(al==="r")x-=w;else if(al==="c")x-=w/2;
    cur.push("BT /"+(b?"F2":"F1")+" "+sz+" Tf "+col(c||[0,0,0])+" rg "+x.toFixed(2)+" "+(H-y).toFixed(2)+" Td ("+esc2(s)+") Tj ET");
  };
  d.rect=function(x,y,w,h,c){cur.push(col(c)+" rg "+x.toFixed(2)+" "+(H-y-h).toFixed(2)+" "+w.toFixed(2)+" "+h.toFixed(2)+" re f")};
  d.line=function(x1,y1,x2,y2,w,c){cur.push(col(c||[0,0,0])+" RG "+w+" w "+x1.toFixed(2)+" "+(H-y1).toFixed(2)+" m "+x2.toFixed(2)+" "+(H-y2).toFixed(2)+" l S")};
  d.footers=function(fn){var n=pages.length;pages.forEach(function(p,i){cur=p;fn(i+1,n)})};
  d.blob=function(){
    var n=pages.length,objs=[],kids=[];
    for(var i=0;i<n;i++)kids.push((5+2*i)+" 0 R");
    objs[1]="<< /Type /Catalog /Pages 2 0 R >>";
    objs[2]="<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>";
    objs[3]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
    objs[4]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
    pages.forEach(function(p,i){
      var data=p.join("\n");
      objs[5+2*i]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+(6+2*i)+" 0 R >>";
      objs[6+2*i]="<< /Length "+data.length+" >>\nstream\n"+data+"\nendstream";
    });
    var out="%PDF-1.4\n",off=[];
    for(var k=1;k<objs.length;k++){off[k]=out.length;out+=k+" 0 obj\n"+objs[k]+"\nendobj\n"}
    var xr=out.length;
    out+="xref\n0 "+objs.length+"\n0000000000 65535 f \n";
    for(var k2=1;k2<objs.length;k2++)out+=("0000000000"+off[k2]).slice(-10)+" 00000 n \n";
    out+="trailer\n<< /Size "+objs.length+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF";
    var u=new Uint8Array(out.length);
    for(var j=0;j<out.length;j++)u[j]=out.charCodeAt(j)&255;
    return new Blob([u],{type:"application/pdf"});
  };
  return d;
}
function oplPdfReport(bln,incAkt,incIns){
  if(incIns===undefined)incIns=true;
  var d=oplPdfDoc(),M=40,R=555,y=0;
  var NAVY=[1,24,67],GRAY=[238,241,246],DK=[30,41,59],RED=[217,26,42],MU=[100,116,139],LN=[210,216,226],WH=[255,255,255];
  var now=new Date(),p2=function(n){return ("0"+n).slice(-2)};
  var stamp=p2(now.getDate())+"/"+p2(now.getMonth()+1)+"/"+now.getFullYear()+" "+p2(now.getHours())+":"+p2(now.getMinutes());
  function head(cont){
    d.rect(0,0,595,58,NAVY);
    d.text(M,26,"LAPORAN PENJUALAN OPL",14,true,"l",WH);
    d.text(M,44,"Daihatsu Astrido Rejeki"+(cont?" (lanjutan)":""),9,false,"l",[200,210,230]);
    d.text(R,26,lpMonthName(bln),12,true,"r",WH);
    d.text(R,44,"Dicetak "+stamp,8.5,false,"r",[200,210,230]);
    return 80;
  }
  function need(h){if(y+h>800){d.add();y=head(true)}}
  function section(name){need(110);d.rect(M,y,R-M,22,GRAY);d.rect(M,y,4,22,RED);d.text(M+12,y+15,name,11,true,"l",NAVY);y+=32}
  function sub(t){need(84);d.text(M,y+9,t,9.5,true,"l",DK);y+=16}
  function note(t){need(30);d.text(M+6,y+11,t,9,false,"l",MU);y+=26}
  function table(cols,rows,lastBold){
    var RH=18;
    function hdr(){
      d.rect(M,y,R-M,RH,NAVY);
      var x=M;
      cols.forEach(function(c){d.text(c.al==="r"?x+c.w-6:x+6,y+12.5,c.h,8.5,true,c.al==="r"?"r":"l",WH);x+=c.w});
      y+=RH;
    }
    need(RH*3);hdr();
    rows.forEach(function(r,i){
      if(y+RH>800){d.add();y=head(true);hdr()}
      var bold=lastBold&&i===rows.length-1;
      if(bold)d.rect(M,y,R-M,RH,GRAY);
      var x=M;
      cols.forEach(function(c,j){d.text(c.al==="r"?x+c.w-6:x+6,y+12.5,r[j],9,bold,c.al==="r"?"r":"l",DK);x+=c.w});
      d.line(M,y+RH,R,y+RH,0.4,LN);
      y+=RH;
    });
    y+=12;
  }
  d.add();y=head(false);
  function cols(spec){   /* spec: [[judul,bobot]]; kolom pertama rata kiri, sisanya rata kanan, lebar total tetap */
    var tot=0,used=0,out=[];
    spec.forEach(function(q){tot+=q[1]});
    spec.forEach(function(q,i){
      var w=i===spec.length-1?(R-M)-used:Math.round(q[1]/tot*(R-M));
      used+=w;out.push({h:q[0],w:w,al:i===0&&spec.first?"l":"r"});
    });
    return out;
  }
  function cols2(spec){var c=cols(spec);c[0].al="l";return c}
  oplBlnData(bln).forEach(function(x){
    section(x.c.n+"   (satuan: "+oplSat(x.c.id)+")");
    var spec=[["Stok awal",1],["Masuk",1],["Terjual",1],["Stok akhir",1.1]],sr=[oplFq(x.aw),oplFq(x.ms),oplFq(x.jl),oplFq(x.ak)];
    if(incAkt){spec.push(["Stock aktual",1.35]);sr.push(oplAkTxt(x))}
    if(incIns){spec.push(["Insentif (Rp)",1.4]);sr.push(rp(x.ins))}
    sub("Ringkasan stok bulanan");table(cols(spec),[sr],false);
    sub("Barang masuk per tanggal");
    if(!x.mdl.length)note("Tidak ada barang masuk di bulan ini.");
    else{
      var mr=x.mdl.map(function(v){return [fmtD(v.tgl),oplFq(v.qty)]});
      mr.push(["TOTAL",oplFq(x.ms)]);
      table(cols2([["Tanggal",1.35],["Masuk",1]]),mr,true);
    }
    sub("Terjual per tanggal");
    if(!x.days.length)note("Belum ada penjualan di bulan ini.");
    else{
      var dr=x.days.map(function(v){return incIns?[fmtD(v.tgl),oplFq(v.qty),rp(v.ins)]:[fmtD(v.tgl),oplFq(v.qty)]});
      dr.push(incIns?["TOTAL",oplFq(x.jl),rp(x.ins)]:["TOTAL",oplFq(x.jl)]);
      table(incIns?cols2([["Tanggal",1.35],["Terjual",1],["Insentif (Rp)",1.05]]):cols2([["Tanggal",1.35],["Terjual",1]]),dr,true);
    }
    if(incAkt){
      sub("Stock aktual (hasil hitung fisik)");
      if(!x.akl.length)note("Belum ada input stock aktual di bulan ini.");
      else{
        var ar=x.akl.map(function(v){
          var sis=oplStock(x.c.id,v.tgl,true),sel=Math.round((v.qty-sis)*100)/100;
          return [fmtD(v.tgl),oplFq(v.qty),oplFq(sis),(sel>0?"+":"")+oplFq(sel)];
        });
        table(cols2([["Tanggal",1.3],["Stock aktual",1],["Stok sistem",1],["Selisih",1]]),ar,false);
      }
    }
    y+=6;
  });
  d.footers(function(i,n){
    d.line(M,812,R,812,0.5,LN);
    d.text(M,825,"Laporan Penjualan OPL - "+lpMonthName(bln),8,false,"l",MU);
    d.text(R,825,"Halaman "+i+" / "+n,8,false,"r",MU);
  });
  return d.blob();
}

/* ---- Pengaturan: jenis OPL (nama, satuan, dan insentif per satuan; tersimpan otomatis saat diisi) ---- */
function oplSetRow(c){
  var r=document.createElement("div");r.className="c";r.setAttribute("data-id",c.id||"");r.style.marginBottom="10px";
  r.innerHTML='<label>Nama OPL</label><input class="caps onm" placeholder="Nama OPL" autocomplete="off" value="'+esc(c.n)+'">'
   +'<div class="g"><div><label>Satuan</label><input class="osat" placeholder="pcs" autocomplete="off" value="'+esc(c.sat||"pcs")+'"></div>'
   +'<div><label>Insentif per satuan (Rp)</label><input class="oin" inputmode="numeric" placeholder="0" autocomplete="off" value="'+(c.ins?c.ins:"")+'"></div></div>'
   +'<button type="button" class="b o opl-act" style="margin-top:10px">Hapus OPL</button>';
  capsInput(r.querySelector(".onm"));
  r.querySelector(".onm").addEventListener("change",function(){oplSetCommit(true)});
  r.querySelector(".oin").addEventListener("change",function(){oplSetCommit(true)});
  r.querySelector(".osat").addEventListener("change",function(){oplSetCommit(true)});
  r.querySelector("button").onclick=function(){
    var id=r.getAttribute("data-id");
    if(id&&(OPL.masuk.some(function(x){return x.cat===id})||OPL.jual.some(function(x){return x.cat===id}))){toast("OPL ini sudah punya transaksi, tidak bisa dihapus");return}
    r.remove();
  };
  return r;
}
function oplSetRender(){
  var box=$("oplSetList");if(!box)return;
  box.innerHTML="";
  OPL.cats.forEach(function(c){box.appendChild(oplSetRow(c))});
}
/* auto=true: simpan diam-diam tanpa menggambar ulang daftar (supaya kursor tidak hilang) */
function oplSetCommit(auto){
  var rows=Array.prototype.slice.call($("oplSetList").children),seen={},out=[],err="";
  rows.forEach(function(r){
    if(err)return;
    var n=r.querySelector(".onm").value.trim().toUpperCase(),id=r.getAttribute("data-id"),old=id?oplCat(id):null;
    if(!n){err="Nama OPL tidak boleh kosong";return}
    if(seen[n]){err="Nama OPL ganda: "+n;return}
    seen[n]=1;
    out.push({id:id||oplId(),n:n,ins:num(r.querySelector(".oin").value),awal:old?old.awal:0,sat:(r.querySelector(".osat").value.trim().toLowerCase()||"pcs")});
  });
  if(err){toast(err);return false}
  if(!out.length){toast("Minimal harus ada 1 OPL");return false}
  var keep={};out.forEach(function(c){keep[c.id]=1});
  var lost=OPL.cats.filter(function(c){return !keep[c.id]&&(OPL.masuk.some(function(x){return x.cat===c.id})||OPL.jual.some(function(x){return x.cat===c.id}))});
  if(lost.length){toast("OPL "+lost[0].n+" sudah punya transaksi, tidak bisa dihapus");return false}
  OPL.cats.forEach(function(c){if(!keep[c.id])oplTomb("cat:"+c.id)});
  OPL.aktual.forEach(function(x){if(!keep[x.cat])oplTomb("aktual:"+x.id)});
  OPL.aktual=OPL.aktual.filter(function(x){return keep[x.cat]});
  OPL.cats=out;oplSv();
  rows.forEach(function(r,i){r.setAttribute("data-id",out[i].id)});
  toast(auto?"Tersimpan":"Daftar OPL tersimpan");
  if(!auto)oplSetRender();
  return true;
}
$("oplSetAdd").onclick=function(){var r=oplSetRow({id:"",n:"",ins:0,awal:0,sat:"pcs"});$("oplSetList").appendChild(r);r.querySelector(".onm").focus()};
$("oplSetSave").onclick=function(){oplSetCommit(false)};


/* ---- Sinkron ke Google Sheet (sheet "engine purchaging", Apps Script yang sama dengan data estimasi) ---- */
var OPL_URL="https://script.google.com/macros/s/AKfycbyK_UAfxtYtMhtSDgnG0-2qrsjOcrQZ0emfLaQEkA4_PgrXrnbfSCeX0tIbFmF0w3bFdw/exec";   /* sama dengan URL_GS */
var OPL_TOKEN="astrido1234";   /* sama dengan TOKEN di Code.gs */
var OPL_TYPES=["cat","masuk","jual","aktual"],oplBusy=false,oplErr=false,oplLast=0,oplT=null;
function oplList(t){return t==="cat"?OPL.cats:OPL[t]}
function oplJ(r){var o={};for(var k in r)if(k!=="u")o[k]=r[k];return JSON.stringify(o)}
function oplTomb(key){OPL.del[key]=Date.now();delete OPL.syn[key]}
function oplCatNameOf(id){var c=oplCat(id);return c?c.n:""}
function oplDirty(){
  var out=[];
  OPL_TYPES.forEach(function(t){oplList(t).forEach(function(r){var key=t+":"+r.id,j=oplJ(r);if(OPL.syn[key]!==j)out.push({t:t,r:r,key:key,j:j})})});
  return out;
}
function oplInd(){
  var el=$("oplSyncInd");if(!el)return;var t;
  if(!SHEET_ON)t="Sinkron Google Sheet mati";
  else if(!navigator.onLine)t="Offline \u00b7 data dikirim saat online";
  else if(oplErr)t="Gagal sinkron \u00b7 mencoba lagi otomatis";
  else if(oplBusy)t="Menyinkronkan\u2026";
  else if(oplLast){var d=new Date(oplLast);t="Tersinkron "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+" \u00b7 sheet \"engine purchaging\""}
  else t="Menghubungkan\u2026";
  el.textContent=t;
}
function oplPull(){
  return fetch(OPL_URL+"?opl=1&token="+encodeURIComponent(OPL_TOKEN)).then(function(r){return r.json()}).then(function(d){
    if(!d||!d.ok)throw new Error(d&&d.error||"?");
    var first=!OPL.synced,changed=false;
    (d.rows||[]).forEach(function(rr){
      var key=String(rr.key),p=key.split(":"),t=p[0],id=p.slice(1).join(":"),u=Number(rr.u)||0,arr=oplList(t);
      if(!arr||!id)return;
      var idx=-1;for(var i=0;i<arr.length;i++)if(arr[i].id===id){idx=i;break}
      var loc=idx>-1?arr[idx]:null;
      if(Number(rr.del)){
        if(loc&&(first||(loc.u||0)<=u)){arr.splice(idx,1);delete OPL.syn[key];changed=true}
        return;
      }
      var r;try{r=JSON.parse(rr.json)}catch(e){return}
      if(OPL.del[key]&&OPL.del[key]>=u)return;
      if(!loc){r.u=u;arr.push(r);OPL.syn[key]=oplJ(r);changed=true;return}
      var clean=OPL.syn[key]===oplJ(loc);
      if(first||(u>(loc.u||0)&&clean)){
        for(var k in loc)delete loc[k];
        for(var k2 in r)loc[k2]=r[k2];
        loc.u=u;OPL.syn[key]=oplJ(loc);changed=true;
      }
    });
    if(!OPL.cats.length)OPL.cats.push({id:oplId(),n:"ENGINE PURCHAGING",ins:0,awal:0});
    OPL.synced=1;oplSv(true);
    if(changed){
      var ae=document.activeElement,typing=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)&&$("vopl").contains(ae);
      if(!$("vopl").classList.contains("hide")&&!typing)oplRender();
    }
  });
}
function oplPush(){
  var d=oplDirty(),now=Date.now(),rows=[],delSent={};
  d.forEach(function(x){x.r.u=Math.max(now,(x.r.u||0)+1);rows.push({key:x.key,u:x.r.u,json:x.j,opl:x.t==="cat"?x.r.n:oplCatNameOf(x.r.cat)})});
  Object.keys(OPL.del).forEach(function(k){delSent[k]=OPL.del[k];rows.push({key:k,u:OPL.del[k],del:1,json:"",opl:""})});
  if(!rows.length)return Promise.resolve();
  oplSv(true);
  return fetch(OPL_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({token:OPL_TOKEN,opl:1,rows:rows})}).then(function(r){return r.json()}).then(function(res){
    if(!res||!res.ok)throw new Error(res&&res.error||"?");
    d.forEach(function(x){OPL.syn[x.key]=x.j});
    Object.keys(delSent).forEach(function(k){if(OPL.del[k]===delSent[k])delete OPL.del[k]});
    oplSv(true);
  });
}
function oplSync(){
  if(!SHEET_ON||oplBusy||!navigator.onLine){oplInd();return}
  oplBusy=true;oplErr=false;oplInd();
  oplPull().then(oplPush).then(function(){oplLast=Date.now()}).catch(function(e){oplErr=true;try{console.error(e)}catch(x){}}).then(function(){
    oplBusy=false;oplInd();
    if(!oplErr&&(oplDirty().length||Object.keys(OPL.del).length))oplSyncSoon();
  });
}
function oplSyncSoon(){clearTimeout(oplT);oplT=setTimeout(oplSync,700)}
setInterval(function(){if(!document.hidden&&($("vopl")&&!$("vopl").classList.contains("hide")||oplErr||oplDirty().length||Object.keys(OPL.del).length))oplSync()},30000);
document.addEventListener("visibilitychange",function(){if(!document.hidden&&!$("vopl").classList.contains("hide"))oplSync()});
window.addEventListener("online",oplSync);window.addEventListener("offline",oplInd);
setTimeout(oplSync,1500);
