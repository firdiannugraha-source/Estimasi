/* Menu Database saran mekanik */
/* ---- Database: saran mekanik yang part-nya belum diganti (Pending) ---- */
var DB_PER=50, dbPg=1;
function dbRows(){
  var out=[];
  DB.rows.forEach(function(r){
    if(r.fuClosed)return;   // part sudah terpasang
    var its=(r.items&&r.items.length)?r.items:(r.saran||[]).map(function(n){return {nama:n,kp:""}});
    var names=its.filter(function(it){return it.kp!=="Diganti"}).map(function(it){return it.nama}).filter(Boolean);
    if(names.length)out.push({r:r,names:names});
  });
  out.sort(function(a,b){var x=String(a.r.tgl||""),y=String(b.r.tgl||"");return x<y?1:x>y?-1:(b.r.id-a.r.id)});
  return out;
}
function hapusRow(id){
  if(!canDel()){toast("Login dulu untuk menghapus data");return}
  DB.rows=DB.rows.filter(function(x){return x.id!==id});
  sv();
  try{dbRender()}catch(e){}
  try{fuBadge()}catch(e){}
  toast("Data dihapus permanen");
}
function dbRender(){
  var list=dbRows(), body=$("dbBody"), nav=$("dbNav");
  var pages=Math.max(1,Math.ceil(list.length/DB_PER));
  if(dbPg>pages)dbPg=pages; if(dbPg<1)dbPg=1;
  nav.innerHTML="";
  if(!list.length){$("dbInfo").textContent="";body.innerHTML='<div class="sub" style="margin:0">Belum ada saran part yang belum diganti.</div>';return}
  var from=(dbPg-1)*DB_PER, shown=list.slice(from,from+DB_PER);
  $("dbInfo").textContent="Menampilkan "+(from+1)+"\u2013"+(from+shown.length)+" dari "+list.length+" data";
  var maxN=0;shown.forEach(function(x){if(x.names.length>maxN)maxN=x.names.length});
  var h='<div class="db-wrap"><table class="db-t"><thead><tr><th>Tanggal</th><th>Mekanik</th><th>Plat Nomor</th><th>Tipe Kendaraan</th><th>PDF</th>';
  for(var i=1;i<=maxN;i++)h+='<th>Saran '+i+'</th>';
  h+=(canDel()?'<th class="del-c">Hapus</th>':'')+'</tr></thead><tbody>';
  shown.forEach(function(x){
    h+='<tr><td class="nw">'+esc(fmtD(x.r.tgl))+'</td><td>'+esc(x.r.mek||"-")+'</td><td class="nw"><b>'+esc(x.r.nopol)+'</b></td><td>'+esc(x.r.tipe||"-")+'</td><td class="nw"><button type="button" class="pdf-btn" data-pdf="'+esc(x.r.id)+'" aria-label="Unduh PDF">'+ic("dl")+'</button> <button type="button" class="pdf-btn" data-jpg="'+esc(x.r.id)+'" aria-label="Unduh JPG" style="font-size:11px;font-weight:700;letter-spacing:.2px">JPG</button></td>';
    for(var j=0;j<maxN;j++)h+='<td>'+(x.names[j]!==undefined?esc(x.names[j]):"")+'</td>';
    if(canDel())h+='<td class="del-c nw"><button type="button" class="del-btn" data-del="'+esc(x.r.id)+'" aria-label="Hapus permanen" title="Hapus permanen">'+ic("trash")+'</button></td>';
    h+='</tr>';
  });
  body.innerHTML=h+'</tbody></table></div>';
  Array.prototype.forEach.call(body.querySelectorAll("button[data-pdf]"),function(b){
    b.onclick=function(){var id=b.getAttribute("data-pdf");unduhPdf(DB.rows.filter(function(r){return String(r.id)===id})[0])};
  });
  Array.prototype.forEach.call(body.querySelectorAll("button[data-jpg]"),function(b){
    b.onclick=function(){var id=b.getAttribute("data-jpg");unduhJpg(DB.rows.filter(function(r){return String(r.id)===id})[0])};
  });
  Array.prototype.forEach.call(body.querySelectorAll("button[data-del]"),function(b){
    b.onclick=function(){
      var id=b.getAttribute("data-del"),r=DB.rows.filter(function(x){return String(x.id)===id})[0];
      if(!r)return;
      if(!confirm("HAPUS PERMANEN data ini?\n\n"+r.nopol+" \u00b7 "+(r.tipe||"-")+" \u00b7 "+fmtD(r.tgl)+"\n\nData dihapus dari semua menu dan dari Google Sheet. Tindakan ini tidak bisa dibatalkan."))return;
      hapusRow(r.id);
    };
  });
  if(pages>1){
    nav.style.cssText="display:flex;align-items:center;gap:8px;margin-top:12px";
    var bp=document.createElement("button");bp.type="button";bp.className="b o";bp.textContent="\u2190 Sebelumnya";bp.style.cssText="flex:1;width:auto";bp.disabled=dbPg<=1;if(bp.disabled)bp.style.opacity=".4";
    var bn=document.createElement("button");bn.type="button";bn.className="b o";bn.textContent="Berikutnya \u2192";bn.style.cssText="flex:1;width:auto";bn.disabled=dbPg>=pages;if(bn.disabled)bn.style.opacity=".4";
    var lb=document.createElement("div");lb.style.cssText="font-size:13px;text-align:center;white-space:nowrap";lb.textContent="Hal "+dbPg+" / "+pages;
    bp.onclick=function(){dbPg--;dbRender();$("dbCard").scrollIntoView({behavior:"smooth",block:"start"})};
    bn.onclick=function(){dbPg++;dbRender();$("dbCard").scrollIntoView({behavior:"smooth",block:"start"})};
    nav.appendChild(bp);nav.appendChild(lb);nav.appendChild(bn);
  }else nav.style.cssText="";
}

