/* PDF estimasi (jsPDF): unduh dan cetak */
/* ---- PDF Estimasi: digambar langsung dengan jsPDF (vektor), mengikuti template ---- */
var PDF_POS={logo:[0,0,560,240],title:[586,16,254,50],deco:[1460,44,106,108],bar:[0,250,1588,66]};

function pdfClean(s){return String(s==null?"":s).replace(/[^\x20-\x7E\xA0-\xFF]/g,"").toUpperCase()}
function pdfTgl(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(s||"")}

/* Isi dokumen: menu SA setelah dikonfirmasi = hanya part yang belum diganti (Pending); selain itu semua part */
function pdfSrc(r){
  var all=(r.items&&r.items.length)?r.items:(r.saran||[]).map(function(n){return {nama:n,st:"",harga:""}});
  return (typeof role!=="undefined"&&role==="sa"&&r.konfirm)?all.filter(function(it){return it.kp==="Pending"}):all;
}
function pdfKosong(r){
  if(pdfSrc(r).length)return false;
  toast("Semua part sudah diganti, tidak ada part yang belum diganti");return true;
}

function buatPdf(r,mode){
  var J=(mode==="jpg")?CanvasDoc:window.jspdf.jsPDF;   /* mode jpg: gambar yang sama dilukis ke canvas */
  var doc=new J({unit:"pt",format:"a4",orientation:"portrait"});
  var S=doc.internal.pageSize.getWidth()/1588;          /* semua koordinat = piksel template (1588 x 2246) */
  var X=[120,170,730,880,1030,1200,1290,1470];          /* batas kolom: NO | SPAREPART | HARGA | JASA | TOTAL (kosong) | STOK | GANTI/TIDAK (kosong) */
  var T0=415, HH=36, RH0=44, RH=44, K=1, R0=T0+HH, BOT_MAX=1700;                   /* atas tabel, tinggi header, tinggi baris, awal baris */
  var NAVY=[0,27,59], BLUE=[35,160,218], HEAD=[43,159,220];

  function col(c){doc.setTextColor(c[0],c[1],c[2])}
  function font(w,px){doc.setFont("helvetica",w);doc.setFontSize(px*S)}
  function wid(t){return doc.getTextWidth(t)/S}
  function tx(t,x,y,o){doc.text(String(t),x*S,y*S,o||{})}
  function fit(t,w,px,max){font(w,px);var k=wid(t);return k>max?px*max/k:px}
  function dotted(){doc.setDrawColor(0,0,0);doc.setLineWidth(2.2*S);doc.setLineCap("butt");doc.setLineDashPattern([2.2*S,2.2*S],0)}
  function solid(){doc.setLineDashPattern([],0)}
  function ln(x1,y1,x2,y2){doc.line(x1*S,y1*S,x2*S,y2*S)}
  function img(k){var p=PDF_POS[k];doc.addImage(PDF_IMG[k],"PNG",p[0]*S,p[1]*S,p[2]*S,p[3]*S,"hdr_"+k,"FAST")}

  /* ---- data ---- */
  var src=pdfSrc(r);
  var items=src.map(function(it){
    return {nama:pdfClean(it.nama)+(it.pn?" "+pdfClean(it.pn):""),ada:it.st==="Ada",harga:it.harga?rp(num(it.harga)):"",hn:num(it.harga),jn:num(it.jasa)};
  });
  var total=items.reduce(function(a,it){return a+it.hn},0);
  var totalJasa=items.reduce(function(a,it){return a+it.jn},0), pakaiJasa=totalJasa>0;   /* kolom JASA, TOTAL dan TOTAL PART + JASA terisi hanya bila ada harga jasa; bila tidak, tetap kosong untuk ditulis manual */
  var np=pdfClean(r.nopol);
  var tipeRaw=pdfClean(r.tipe);
  var tp=(/^DAIHATSU\b/.test(tipeRaw)?"":"DAIHATSU ")+tipeRaw+(r.thn?" "+pdfClean(r.thn):"");
  var sa=pdfClean(r.sa), mek=pdfClean(r.mek), hp=pdfClean(r.hp), tgl=pdfClean(pdfTgl(r.tgl));

  /* ---- selalu 1 halaman A4, minimal 10 baris, tinggi baris menyesuaikan ---- */
  var pages=[items.slice()];
  while(pages[0].length<10)pages[0].push({nama:"",ada:false,harga:"",hn:0,jn:0});
  RH=Math.min(RH0,(BOT_MAX-R0)/pages[0].length);
  K=RH/RH0;

  function header(){
    img("logo");img("title");img("deco");img("bar");
    var s=fit(np,"bold",50,300);font("bold",s);col(BLUE);tx(np,590,132);
    s=fit(tp,"bold",27,380);font("bold",s);col([17,17,17]);tx(tp,588,171);
    var R=1426, MX=400;
    if(sa){
      s=fit(sa,"bold",28,MX);font("bold",s);col([30,58,120]);tx(sa,R,75,{align:"right"});
      var w=wid(sa);doc.setDrawColor(30,58,120);doc.setLineWidth(2.4*S);solid();ln(R-w,81,R,81);
    }
    font("normal",28);col([60,60,60]);tx(tgl,R,108,{align:"right"});
    pair("No.HP: ",hp,140);
    pair("Teknisi : ",mek,174);
    function pair(lab,val,y){
      font("bold",28);var wv=wid(val);font("normal",28);var wl=wid(lab);
      var k=(wv+wl)>MX?MX/(wv+wl):1;
      font("bold",28*k);col([38,38,38]);tx(val,R,y,{align:"right"});
      font("normal",28*k);col([60,60,60]);tx(lab,R-wv*k,y,{align:"right"});
    }
  }

  function box(cx,cy,on){
    var z=26*K,x=cx-z/2,y=cy-z/2;
    doc.setDrawColor(114,114,112);doc.setLineWidth(2.2*K*S);solid();
    doc.roundedRect(x*S,y*S,z*S,z*S,5*K*S,5*K*S,"S");
    if(on){
      doc.setDrawColor(85,85,85);doc.setLineWidth(2.4*K*S);doc.setLineCap("round");
      ln(x+6*K,y+14*K,x+11*K,y+19*K);ln(x+11*K,y+19*K,x+20*K,y+8*K);
      doc.setLineCap("butt");
    }
  }

  pages.forEach(function(rows,pi){
    if(pi>0)doc.addPage();
    header();
    var last=(pi===pages.length-1);
    var bottom=R0+rows.length*RH;

    /* header tabel */
    doc.setFillColor(HEAD[0],HEAD[1],HEAD[2]);
    doc.rect(X[0]*S,T0*S,(X[7]-X[0])*S,HH*S,"F");
    var HT=["NO","SPAREPART","HARGA","JASA","TOTAL","STOK","GANTI/TIDAK"];
    col(NAVY);
    HT.forEach(function(t,i){var hs=fit(t,"bold",21,X[i+1]-X[i]-12);font("bold",hs);tx(t,(X[i]+X[i+1])/2,T0+26,{align:"center"})});

    /* isi baris */
    rows.forEach(function(it,i){
      var y=R0+i*RH, no=0;
      for(var p=0;p<pi;p++)no+=pages[p].length;
      col([9,9,9]);
      font("normal",20*K);tx(no+i+1,(X[0]+X[1])/2,y+RH*0.66,{align:"center"});
      var s=fit(it.nama,"normal",20*K,X[2]-X[1]-14);font("normal",s);if(it.nama)tx(it.nama,X[1]+7,y+RH*0.66);
      /* kolom GANTI/TIDAK selalu kosong (diisi manual dengan pulpen); JASA dan TOTAL terisi bila ada harga jasa */
      box((X[5]+X[6])/2,y+RH/2,it.ada);
      if(it.harga){var hs2=fit(it.harga,"normal",20*K,X[3]-X[2]-14);font("normal",hs2);tx(it.harga,X[2]+7,y+RH*0.66)}
      if(pakaiJasa&&it.nama){
        if(it.jn>0){var js2=rp(it.jn),hj=fit(js2,"normal",20*K,X[4]-X[3]-14);font("normal",hj);tx(js2,X[3]+7,y+RH*0.66)}
        var tt=rp(it.hn+it.jn),ht=fit(tt,"normal",20*K,X[5]-X[4]-14);font("normal",ht);tx(tt,X[4]+7,y+RH*0.66);
      }
    });

    /* garis titik tabel */
    dotted();
    ln(X[0],T0,X[7],T0);
    for(var i=0;i<=rows.length;i++)ln(X[0],R0+i*RH,X[7],R0+i*RH);
    X.forEach(function(x){ln(x,T0,x,bottom)});

    if(last){
      /* TOTAL HARGA SPAREPART (kiri, jarak 3 baris dari baris terakhir) */
      var a=bottom+3*RH, LX=X[0], MX=LX+440, VX=LX+680;
      dotted();
      ln(LX,a,VX,a);ln(LX,a+61,VX,a+61);
      [LX,MX,VX].forEach(function(x){ln(x,a,x,a+61)});
      font("bold",20);col([0,0,0]);tx("TOTAL HARGA SPAREPART",LX+7,a+37);
      font("bold",22);tx(rp(total),MX+7,a+37);
      /* TOTAL HARGA PART + JASA: terisi bila ada harga jasa, bila tidak dikosongkan (diisi manual dengan pulpen) */
      var b=a+61+22;
      dotted();
      ln(LX,b,VX,b);ln(LX,b+61,VX,b+61);
      [LX,MX,VX].forEach(function(x){ln(x,b,x,b+61)});
      font("bold",20);col([0,0,0]);tx("TOTAL HARGA PART + JASA",LX+7,b+37);
      if(pakaiJasa){font("bold",22);tx(rp(total+totalJasa),MX+7,b+37)}
      /* tanda tangan */
      font("bold",20);col([0,0,0]);tx("SERVICE ADVISOR",120,2052);
      if(sa){var s2=fit(sa,"bold",20,600);font("bold",s2);tx(sa,120,2164)}
    }
    if(pages.length>1){font("normal",18);col([90,90,90]);tx("Hal. "+(pi+1)+" / "+pages.length,794,2215,{align:"center"})}
  });

  var fn="estimasi-"+(np.replace(/[^A-Z0-9]+/g,"-").replace(/^-|-$/g,"")||"part")+".pdf";
  if(mode==="print")cetakBlob(doc.output("blob"));else if(mode==="jpg")doc.saveJpg(fn.replace(/\.pdf$/,".jpg"));else doc.save(fn);
}

function unduhPdf(r){
  if(!r||pdfKosong(r))return;
  if(!(window.jspdf&&window.jspdf.jsPDF)){toast("PDF belum tersedia, cek koneksi internet");return}
  try{buatPdf(r)}catch(e){toast("Gagal membuat PDF")}
}
/* cetak: PC langsung membuka dialog print; HP membuka PDF di tab baru (cetak/bagikan dari sana) */
function cetakBlob(blob){
  var url=URL.createObjectURL(blob);
  var mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if(mobile){
    var w=window.open(url,"_blank");
    if(!w)toast("Izinkan pop-up agar PDF bisa dibuka untuk dicetak");
    setTimeout(function(){URL.revokeObjectURL(url)},300000);
    return;
  }
  var f=document.createElement("iframe");
  f.style.cssText="position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
  f.onload=function(){setTimeout(function(){
    try{f.contentWindow.focus();f.contentWindow.print()}
    catch(e){window.open(url,"_blank")}
  },300)};
  f.src=url;document.body.appendChild(f);
  setTimeout(function(){try{document.body.removeChild(f)}catch(e){}URL.revokeObjectURL(url)},300000);
}
function cetakPdf(r){
  if(!r||pdfKosong(r))return;
  if(!(window.jspdf&&window.jspdf.jsPDF)){toast("PDF belum tersedia, cek koneksi internet");return}
  try{buatPdf(r,"print")}catch(e){toast("Gagal membuat PDF")}
}

/* ---- JPG: memakai kode gambar PDF yang sama (buatPdf), tetapi dilukis ke canvas 1588 x 2246 px ---- */
function CanvasDoc(){
  var W=1588,H=2246,c=document.createElement("canvas");c.width=W;c.height=H;
  var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
  var st="normal",sz=20,tc="#000",d=this;
  function rgb(r,g,b){return "rgb("+r+","+g+","+b+")"}
  function f(){x.font=st+" "+sz+"px Helvetica,Arial,'Liberation Sans',sans-serif"}
  d.internal={pageSize:{getWidth:function(){return W}}};
  d.setTextColor=function(r,g,b){tc=rgb(r,g,b)};
  d.setFont=function(n,s){st=s||"normal";f()};
  d.setFontSize=function(n){sz=n;f()};
  d.getTextWidth=function(t){f();return x.measureText(String(t)).width};
  d.text=function(t,px,py,o){f();x.fillStyle=tc;x.textAlign=(o&&o.align)||"left";x.textBaseline="alphabetic";x.fillText(String(t),px,py)};
  d.setDrawColor=function(r,g,b){x.strokeStyle=rgb(r,g,b)};
  d.setFillColor=function(r,g,b){x.fillStyle=rgb(r,g,b)};
  d.setLineWidth=function(w){x.lineWidth=w};
  d.setLineCap=function(k){x.lineCap=k};
  d.setLineDashPattern=function(a,p){x.setLineDash(a);x.lineDashOffset=p||0};
  d.line=function(a,b,e,g){x.beginPath();x.moveTo(a,b);x.lineTo(e,g);x.stroke()};
  d.rect=function(a,b,w,h,s){if(s==="F")x.fillRect(a,b,w,h);else x.strokeRect(a,b,w,h)};
  d.roundedRect=function(a,b,w,h,r){
    x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();x.stroke();
  };
  d.addImage=function(data,fmt,a,b,w,h){var im=CanvasDoc.imgs[data];if(im)x.drawImage(im,a,b,w,h)};
  d.addPage=function(){};
  d.saveJpg=function(fn){
    c.toBlob(function(bl){
      if(!bl){toast("Gagal membuat JPG");return}
      var u=URL.createObjectURL(bl),a=document.createElement("a");
      a.href=u;a.download=fn;document.body.appendChild(a);a.click();
      setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(u)},1000);
    },"image/jpeg",.92);
  };
}
CanvasDoc.imgs={};
function unduhJpg(r){
  if(!r||pdfKosong(r))return;
  Promise.all(Object.keys(PDF_IMG).map(function(k){
    return new Promise(function(res){
      var u=PDF_IMG[k];
      if(CanvasDoc.imgs[u])return res();
      var im=new Image();im.onload=function(){CanvasDoc.imgs[u]=im;res()};im.onerror=function(){res()};im.src=u;
    });
  })).then(function(){
    try{buatPdf(r,"jpg")}catch(e){toast("Gagal membuat JPG")}
  });
}

/* Satu tombol "Unduh": setelah ditekan muncul popup pilihan PDF atau JPG */
function unduhPilih(r){
  if(!r||pdfKosong(r))return;
  var old=document.getElementById("fmtModal");if(old&&old.parentNode)old.parentNode.removeChild(old);
  var m=document.createElement("div");m.id="fmtModal";m.className="lg-modal";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");
  var box=document.createElement("div");box.className="lg-box";box.style.position="relative";
  function tutup(){if(m.parentNode)m.parentNode.removeChild(m)}
  var x=document.createElement("button");x.type="button";x.className="pdf-btn";x.setAttribute("aria-label","Tutup");x.innerHTML=ic("x");
  x.style.cssText="position:absolute;top:10px;right:10px;width:34px;height:34px";x.onclick=tutup;box.appendChild(x);
  var t=document.createElement("div");t.className="section-title";t.style.paddingRight="40px";t.textContent="Unduh sebagai";box.appendChild(t);
  var sb=document.createElement("div");sb.className="sub";sb.style.marginTop="0";
  sb.textContent=((r.tipe||"")+" "+(r.nopol||"")).trim()+((typeof role!=="undefined"&&role==="sa"&&r.konfirm)?" (part yang belum diganti)":"");box.appendChild(sb);
  [["PDF","b",unduhPdf],["JPG","b o",unduhJpg]].forEach(function(o){
    var b=document.createElement("button");b.type="button";b.className=o[1];
    b.style.cssText="margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px";
    b.innerHTML=ic("dl")+o[0];b.onclick=function(){tutup();o[2](r)};box.appendChild(b);
  });
  m.appendChild(box);m.addEventListener("click",function(e){if(e.target===m)tutup()});
  document.body.appendChild(m);
}
