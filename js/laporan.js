/* Menu Laporan Penjualan Mekanik */
/* ---- Laporan penjualan mekanik (dibagi rata kalau mekanik > 1) ---- */
function lpData(bln){
  var res={},tot={unit:0,part:0,jual:0};
  DB.rows.forEach(function(r){
    if(String(r.tgl||"").slice(0,7)!==bln)return;
    var its=(r.items||[]).filter(function(it){return it.kp==="Diganti"});
    var names=String(r.mek||"").split(",").map(function(x){return x.trim().toUpperCase()}).filter(Boolean);
    if(!names.length)names=["(TANPA MEKANIK)"];
    var n=names.length,jual=0;
    its.forEach(function(it){jual+=num(it.harga)});
    if(!its.length)return;
    names.forEach(function(m){
      var o=res[m]||(res[m]={unit:0,part:0,jual:0});
      o.unit+=1;o.part+=its.length/n;o.jual+=jual/n;
    });
    tot.unit+=1;tot.part+=its.length;tot.jual+=jual;
  });
  var list=Object.keys(res).map(function(k){return {n:k,unit:res[k].unit,part:res[k].part,jual:res[k].jual}});
  list.sort(function(a,b){return b.jual-a.jual});
  return {list:list,tot:tot};
}
function lpFmtPart(x){return (Math.round(x*10)/10).toString().replace(".",",")}
function lpMonthName(b){var m=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],p=b.split("-");return m[+p[1]-1]+" "+p[0]}
var lpCsvData=null;
function lpRender(){
  var inp=$("lpBln");
  if(!inp.value)inp.value=tYMD(new Date()).slice(0,7);
  var bln=inp.value,d=lpData(bln),body=$("lpBody");
  lpCsvData=null;
  if(!d.list.length){body.innerHTML='<div class="sub" style="margin:0">Belum ada part yang diganti di '+esc(lpMonthName(bln))+'.</div>';return}
  var h='<div class="db-wrap"><table class="db-t"><thead><tr><th>Mekanik</th><th>Unit</th><th>Part diganti</th><th>Penjualan</th></tr></thead><tbody>';
  d.list.forEach(function(x){
    h+='<tr><td class="nw"><b>'+esc(x.n)+'</b></td><td class="nw">'+x.unit+'</td><td class="nw">'+lpFmtPart(x.part)+'</td><td class="nw">Rp '+rp(x.jual)+'</td></tr>';
  });
  h+='<tr><td class="nw"><b>TOTAL</b></td><td class="nw"><b>'+d.tot.unit+'</b></td><td class="nw"><b>'+d.tot.part+'</b></td><td class="nw"><b>Rp '+rp(d.tot.jual)+'</b></td></tr></tbody></table></div>';
  h+='<div class="sub" style="margin:8px 0 0">Kolom Unit = jumlah mobil yang dikerjakan mekanik tersebut. Part dan Penjualan sudah dibagi rata kalau dikerjakan lebih dari 1 mekanik.</div>';
  body.innerHTML=h;
  lpCsvData={bln:bln,d:d};
}
function lpCsvCell(v){v=String(v);return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
$("lpBln").onchange=lpRender;
$("lpCsv").onclick=function(){
  if(!lpCsvData){toast("Belum ada data");return}
  var d=lpCsvData.d,rows=[["Mekanik","Unit","Part diganti","Penjualan (Rp)"]];
  d.list.forEach(function(x){rows.push([x.n,x.unit,Math.round(x.part*10)/10,Math.round(x.jual)])});
  rows.push(["TOTAL",d.tot.unit,d.tot.part,Math.round(d.tot.jual)]);
  var csv="\uFEFF"+rows.map(function(r){return r.map(lpCsvCell).join(";")}).join("\r\n");
  var blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="laporan-mekanik-"+lpCsvData.bln+".csv";
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);document.body.removeChild(a)},500);
  toast("CSV diunduh");
};

