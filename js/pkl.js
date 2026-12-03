/* Menu PKL: planning, ACC, absensi, PDF rekap, sinkron Sheet */
/* ---- PKL: planning, ACC, PKL berlangsung, absensi (data tersimpan di perangkat ini) ---- */
var PKL={list:[],abs:[],del:{},syn:{},synced:0};
function pkLd(){try{var x=JSON.parse(localStorage.getItem("pklDB")||"null");if(x&&x.list){x.abs=x.abs||[];x.del=x.del||{};x.syn=x.syn||{};PKL=x}}catch(e){}}
function pkSv(noSync){try{localStorage.setItem("pklDB",JSON.stringify(PKL))}catch(e){toast("Gagal menyimpan data PKL")}if(!noSync)pkSyncSoon()}
pkLd();
var pkS={tab:"plan",edit:"",tglA:"",bln:""};
var PK_ST={H:"Hadir",I:"Izin",S:"Sakit",A:"Alpa"};
function pkId(){return "p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function pkItem(id){for(var i=0;i<PKL.list.length;i++)if(PKL.list[i].id===id)return PKL.list[i];return null}
function pkDays(a,b){return Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/864e5)+1}
function pkWaktu(p,t){return p.done?"selesai":t<p.mulai?"belum":t>p.selesai?"selesai":"jalan"}
var PK_BATAS="08:00";
function pkJam(r){return String(r&&r.in||"").slice(0,5)}
function pkLate(r){return !!(r&&r.st==="H"&&pkJam(r)&&pkJam(r)>PK_BATAS)}
function pkLateMin(r){var a=pkJam(r).split(":"),b=PK_BATAS.split(":");return (+a[0]*60+ +a[1])-(+b[0]*60+ +b[1])}
function pkLateTag(r){
  if(!r||r.st!=="H"||!pkJam(r))return"";
  return pkLate(r)?'<span class="pkb late">Telat '+pkLateMin(r)+' menit</span>':'<span class="pkb ontime">Tepat waktu</span>';
}
function pkFid(u){var m=String(u||"").match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/);return m?(m[1]||m[2]):""}
function pkNow(){var d=new Date();return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function pkRec(pid,tgl){for(var i=0;i<PKL.abs.length;i++)if(PKL.abs[i].pkl===pid&&PKL.abs[i].tgl===tgl)return PKL.abs[i];return null}
function pkCount(pid,bln){
  var c={H:0,I:0,S:0,A:0,T:0};
  PKL.abs.forEach(function(a){if(a.pkl===pid&&c[a.st]!==undefined&&(!bln||a.tgl.slice(0,7)===bln)){c[a.st]++;if(pkLate(a))c.T++}});
  return c;
}
function pkCntTxt(c){return "Hadir "+c.H+" \u00b7 Izin "+c.I+" \u00b7 Sakit "+c.S+" \u00b7 Alpa "+c.A+(c.T?" \u00b7 Telat "+c.T:"")}
function pkSort(a,b){return a.mulai<b.mulai?-1:a.mulai>b.mulai?1:(a.nama<b.nama?-1:1)}
function pkLists(){
  var t=tYMD(new Date()),acc=PKL.list.filter(function(p){return p.status==="acc"});
  return {
    plan:PKL.list.filter(function(p){return p.status==="plan"}).sort(pkSort),
    tolak:PKL.list.filter(function(p){return p.status==="tolak"}).sort(pkSort),
    akan:acc.filter(function(p){return pkWaktu(p,t)==="belum"}).sort(pkSort),
    jalan:acc.filter(function(p){return pkWaktu(p,t)==="jalan"}).sort(pkSort),
    selesai:acc.filter(function(p){return pkWaktu(p,t)==="selesai"}).sort(function(a,b){return a.selesai<b.selesai?1:-1})
  };
}
function pkOpen(){
  var t=tYMD(new Date());
  pkS.tglA=t;pkS.bln=t.slice(0,7);pkS.edit="";pkS.back="";pkS.det="";pkS.detDay="";
  pkRender();pkInd();pkSync();
}
function pkRender(){
  var L=pkLists(),tabs=$("pkTabs");
  tabs.innerHTML="";
  [["plan","Planning ("+(L.plan.length+L.akan.length)+")"],["jalan","Berlangsung ("+L.jalan.length+")"],["abs","Absensi"],["selesai","Selesai ("+L.selesai.length+")"]].forEach(function(t){
    var b=document.createElement("button");b.type="button";b.textContent=t[1];
    if(pkS.tab===t[0])b.className="on";
    b.onclick=function(){pkS.tab=t[0];pkS.edit="";pkS.back="";pkRender()};
    tabs.appendChild(b);
  });
  ({plan:pkTabPlan,jalan:pkTabJalan,abs:pkTabAbs,selesai:pkTabSelesai})[pkS.tab]($("pkMain"),L);
}
function pkPeriode(p){return esc(fmtD(p.mulai))+" \u2013 "+esc(fmtD(p.selesai))+" ("+pkDays(p.mulai,p.selesai)+" hari)"}
function pkBtn(a,id,txt,primary){return '<button type="button" class="b'+(primary?'':' o')+' opl-act" data-a="'+a+'" data-id="'+esc(id)+'">'+txt+'</button>'}
function pkCard(p,badge,btns,extra){
  return '<div class="pkc"><div class="pkh"><b>'+esc(p.nama)+'</b><span class="pkb">'+badge+'</span></div>'
   +'<div class="sub" style="margin:4px 0 0">'+esc(p.sekolah)+(p.jurusan?' \u00b7 '+esc(p.jurusan):'')+'</div>'
   +'<div class="sub" style="margin:2px 0 0">'+(p.bagian?'Bagian: '+esc(p.bagian)+' \u00b7 ':'')+pkPeriode(p)+'</div>'
   +(p.hp?'<div class="sub" style="margin:2px 0 0">HP: '+esc(p.hp)+'</div>':'')
   +'<div class="sub" style="margin:2px 0 0">Guru pembimbing: '+(p.guru?'<b>'+esc(p.guru)+'</b>':'<i>belum diisi</i>')+(p.guruHp?' \u00b7 <a href="https://wa.me/'+esc(pkWa(p.guruHp))+'" target="_blank" rel="noopener">WA '+esc(p.guruHp)+'</a>':'')+'</div>'
   +(extra||'')
   +(btns?'<div class="pka">'+btns+'</div>':'')+'</div>';
}
function pkBind(m){
  Array.prototype.forEach.call(m.querySelectorAll("[data-a]"),function(b){
    b.onclick=function(){
      var a=b.getAttribute("data-a"),id=b.getAttribute("data-id"),p=pkItem(id);
      if(!p)return;
      if(a==="acc"){
        if(!ADM){toast("ACC hanya bisa dilakukan admin");return}
        p.status="acc";p.accAt=new Date().toISOString();pkSv();toast(p.mulai>tYMD(new Date())?"PKL di-ACC, tetap di Planning sampai tanggal mulai":"PKL di-ACC, masuk ke PKL Berlangsung");
      }else if(a==="tolak"){
        if(!ADM){toast("Hanya admin yang bisa menolak");return}
        if(!confirm("Tolak rencana PKL "+p.nama+"?"))return;
        p.status="tolak";pkSv();toast("Rencana PKL ditolak");
      }else if(a==="balik"){
        if(!ADM){toast("Hanya admin yang bisa mengubah status");return}
        p.status="plan";delete p.accAt;pkSv();toast("Dikembalikan ke Planning");
      }else if(a==="batal"){
        if(!ADM){toast("Hanya admin yang bisa membatalkan ACC");return}
        if(!confirm("Batalkan ACC "+p.nama+"? Data absensinya tetap tersimpan."))return;
        p.status="plan";delete p.accAt;pkSv();toast("ACC dibatalkan, kembali ke Planning");
      }else if(a==="selesai"){
        if(!ADM){toast("Hanya admin yang bisa menyelesaikan PKL");return}
        if(!confirm("Tandai PKL "+p.nama+" sebagai selesai? Peserta tidak bisa absen lagi, data absensinya tetap tersimpan."))return;
        var tg=tYMD(new Date());
        if(p.selesai>tg){p.selesaiAsal=p.selesai;p.selesai=tg}
        p.done=true;p.doneAt=new Date().toISOString();pkSv();toast("PKL "+p.nama+" ditandai selesai");
      }else if(a==="buka"){
        if(!ADM){toast("Hanya admin yang bisa mengaktifkan kembali");return}
        if(!confirm("Aktifkan kembali PKL "+p.nama+"?"))return;
        if(p.selesaiAsal){p.selesai=p.selesaiAsal;delete p.selesaiAsal}
        delete p.done;delete p.doneAt;pkSv();toast("PKL diaktifkan kembali");
      }else if(a==="ubah"){
        pkS.back=pkS.tab==="plan"?(pkS.back||""):pkS.tab;pkS.edit=id;pkS.tab="plan";pkRender();window.scrollTo(0,0);return;
      }else if(a==="absen"){
        pkS.tab="abs";pkS.tglA=tYMD(new Date());pkRender();window.scrollTo(0,0);return;
      }else if(a==="hapus"){
        if(!canDel()&&p.status==="acc"){toast("Login dulu untuk menghapus PKL yang sudah di-ACC");return}
        var nAbs=PKL.abs.filter(function(x){return x.pkl===id}).length;
        var kt=prompt("PERINGATAN: data PKL "+p.nama+" beserta "+nAbs+" data absensinya akan dihapus PERMANEN dan tidak bisa dikembalikan.\n\nKetik HAPUS (huruf besar) untuk melanjutkan:");
        if(kt===null)return;
        if(kt.trim().toUpperCase()!=="HAPUS"||kt.trim()!=="HAPUS"){toast("Dibatalkan, kata konfirmasi tidak sesuai");return}
        pkTomb("pkl:"+id);
        PKL.abs.forEach(function(x){if(x.pkl===id)pkTomb("abs:"+x.id)});
        PKL.list=PKL.list.filter(function(x){return x.id!==id});
        PKL.abs=PKL.abs.filter(function(x){return x.pkl!==id});
        pkSv();toast("Data PKL dihapus");
      }
      pkRender();
    };
  });
}

function pkWa(n){var d=String(n||"").replace(/\D/g,"");if(!d)return"";if(d.charAt(0)==="0")d="62"+d.slice(1);else if(d.charAt(0)==="8")d="62"+d;return d}
function pkSh(s){var p=s.split("-");return p[2]+"/"+p[1]+"/"+p[0].slice(2)}
/* ---- Infografis planning PKL per tahun: 1 baris per siswa, warna per sekolah; ketuk batang untuk detail ---- */
var PK_HR=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],PK_KT={plan:["Menunggu ACC","plan"],akan:["ACC","akan"],jalan:["Berlangsung","jalan"]};
var PK_SC=["#7F77DD","#D85A30","#D4537E","#1D9E75","#378ADD","#BA7517","#2BA8C4","#8BAA2B","#C2457A","#5B6BC0","#E0A100","#4F9D69"];
function pkIso(y,m,d){return y+"-"+("0"+(m+1)).slice(-2)+"-"+("0"+d).slice(-2)}
function pkInfo(L){return '<div class="c accent" id="pkCal"></div>'}
function pkCalRow(x,note){
  var p=x.p,k=PK_KT[x.k];
  return '<div class="pkcal-r"><div><b>'+esc(p.nama)+'</b><small>'+esc(p.bagian||"Bagian belum diisi")+(note?' \u00b7 '+esc(note):'')+'</small>'+(p.guru?'<small>Guru: '+esc(p.guru)+'</small>':'')+'</div><span class="pkm-c '+k[1]+'">'+k[0]+'</span></div>';
}
function pkYD(k){var a=k.split("-");return new Date(+a[0],+a[1]-1,+a[2])}
function pkCalDraw(L){
  var box=$("pkCal");if(!box)return;
  var t=tYMD(new Date()),it=[];
  L.jalan.forEach(function(p){it.push({p:p,k:"jalan"})});
  L.akan.forEach(function(p){it.push({p:p,k:"akan"})});
  L.plan.forEach(function(p){it.push({p:p,k:"plan"})});
  var h='<div class="section-title">'+ic("cal")+' Planning PKL per Tahun</div>';
  if(!it.length){box.innerHTML=h+'<div class="sub" style="margin:8px 0 0">Belum ada data. Grafik terisi setelah ada rencana PKL.</div>';return}
  var cy=+t.slice(0,4),lo=cy,hi=cy;
  it.forEach(function(x){var a=+x.p.mulai.slice(0,4),b=+x.p.selesai.slice(0,4);if(a<lo)lo=a;if(b>hi)hi=b});
  if(!pkS.calY||pkS.calY<lo||pkS.calY>hi){pkS.calY=cy;pkS.calSel=""}
  var Y=pkS.calY,ys=Y+"-01-01",ye=Y+"-12-31",y0=new Date(Y,0,1),yd=Math.round((new Date(Y+1,0,1)-y0)/864e5);
  /* warna per sekolah (tetap sama di semua tahun) */
  var sc={},ks=[];
  it.forEach(function(x){var s=x.p.sekolah||"-";if(!sc[s]){sc[s]=1;ks.push(s)}});ks.sort();
  ks.forEach(function(s,i){sc[s]=PK_SC[i%PK_SC.length]});
  var ps=it.filter(function(x){return x.p.mulai<=ye&&x.p.selesai>=ys}).sort(function(a,b){return pkSort(a.p,b.p)});
  var MN=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"],i;
  h+='<div class="pkcal-n"><button type="button" class="pkcal-pv" aria-label="Tahun sebelumnya"'+(Y<=lo?' disabled':'')+'>‹</button><b>'+Y+'</b><button type="button" class="pkcal-nx" aria-label="Tahun berikutnya"'+(Y>=hi?' disabled':'')+'>›</button></div>';
  if(!ps.length){box.innerHTML=h+'<div class="sub" style="margin:0">Tidak ada siswa PKL di tahun '+Y+'.</div>';bind();return}
  /* jumlah siswa aktif per bulan */
  var cnt=[];for(i=0;i<12;i++){var a=pkIso(Y,i,1),b=pkIso(Y,i,new Date(Y,i+1,0).getDate());cnt.push(ps.filter(function(x){return x.p.mulai<=b&&x.p.selesai>=a}).length)}
  h+='<div class="pky"><div class="pky-h">';
  for(i=0;i<12;i++)h+='<div><span>'+MN[i]+'</span><em>'+cnt[i]+'</em></div>';
  h+='</div><div class="pky-b">';
  if(t>=ys&&t<=ye)h+='<i class="pky-td" style="left:'+((Math.round((pkYD(t)-y0)/864e5)+.5)/yd*100).toFixed(2)+'%"></i>';
  ps.forEach(function(x,n){
    var p=x.p,a=p.mulai<ys?ys:p.mulai,b=p.selesai>ye?ye:p.selesai;
    var l=Math.round((pkYD(a)-y0)/864e5)/yd*100,w=(Math.round((pkYD(b)-y0)/864e5)+1)/yd*100-l;if(w<1.2)w=1.2;
    var id=p.id,cl="pky-bar"+(x.k==="plan"?" plan":"")+(p.mulai<ys?" cl":"")+(p.selesai>ye?" cr":"")+(pkS.calSel===id?" sel":"");
    h+='<div class="pky-r" data-id="'+esc(id)+'"><div class="pky-n"><b>'+esc(p.nama)+'</b><small>'+esc(p.sekolah||"-")+'</small></div><div class="pky-t"><span class="'+cl+'" style="left:'+l.toFixed(2)+'%;width:'+w.toFixed(2)+'%;background:'+sc[p.sekolah||"-"]+'"></span></div></div>';
  });
  h+='</div></div><div class="pkcal-lg">';
  ks.forEach(function(s){var c=ps.filter(function(x){return (x.p.sekolah||"-")===s}).length;if(c)h+='<span><i style="background:'+sc[s]+'"></i>'+esc(s)+' ('+c+')</span>'});
  h+='<span><i class="pky-lp"></i>Menunggu ACC</span></div>';
  var o="";
  if(pkS.calSel){
    var q=null;ps.forEach(function(x){if(x.p.id===pkS.calSel)q=x});
    if(q){var p=q.p;o='<div class="pkcal-g" style="border-color:'+sc[p.sekolah||"-"]+'"><div class="pkcal-sh">Detail<span><a href="#" class="pkcal-rs">Tutup</a></span></div>'+pkCalRow(q,(p.sekolah||"-")+' · '+pkSh(p.mulai)+' - '+pkSh(p.selesai))+'</div>'}
  }else o='<div class="sub" style="margin:10px 0 0">'+ps.length+' siswa dari '+ks.filter(function(s){return ps.some(function(x){return (x.p.sekolah||"-")===s})}).length+' sekolah di '+Y+'. Angka di bawah nama bulan = jumlah siswa PKL. Ketuk batang untuk detail.</div>';
  box.innerHTML=h+o;
  bind();
  function bind(){
    var pv=box.querySelector(".pkcal-pv"),nx=box.querySelector(".pkcal-nx");
    pv.onclick=function(){if(Y>lo){pkS.calY=Y-1;pkS.calSel="";pkCalDraw(L)}};
    nx.onclick=function(){if(Y<hi){pkS.calY=Y+1;pkS.calSel="";pkCalDraw(L)}};
    Array.prototype.forEach.call(box.querySelectorAll(".pky-r"),function(r){r.onclick=function(){var d=r.getAttribute("data-id");pkS.calSel=pkS.calSel===d?"":d;pkCalDraw(L)}});
    var rs=box.querySelector(".pkcal-rs");if(rs)rs.onclick=function(e){e.preventDefault();e.stopPropagation();pkS.calSel="";pkCalDraw(L)};
  }
}

/* daftar sekolah yang pernah diinput, untuk saran autofill */
/* saran guru berdasarkan sekolah yang diketik; nomor WA terisi otomatis bila guru sudah pernah ada datanya */
function pkGuruData(sek,guru){
  sek=String(sek||"").trim().toUpperCase();guru=String(guru||"").trim().toUpperCase();
  var rs=PKL.list.filter(function(p){return p.guru&&(!sek||String(p.sekolah||"").trim().toUpperCase()===sek)&&(!guru||String(p.guru).trim().toUpperCase()===guru)});
  rs.sort(function(x,y){return String(y.dibuat||"")<String(x.dibuat||"")?-1:1});
  return rs;
}
function pkGuruBind(){
  var se=$("pkSek"),gu=$("pkGuru"),hp=$("pkGuruHp"),dl=$("pkGuruList"),auto="";
  if(!se||!gu||!hp||!dl)return;
  function opts(){
    var seen={},o="";
    if(!se.value.trim()){dl.innerHTML="";return}
    pkGuruData(se.value,"").forEach(function(p){var k=String(p.guru).trim().toUpperCase();if(k&&!seen[k]){seen[k]=1;o+='<option value="'+esc(k)+'">'}});
    dl.innerHTML=o;
  }
  function fill(){
    var v=gu.value.trim().toUpperCase();if(!v||!se.value.trim())return;
    var rs=pkGuruData(se.value,v);
    var no="";for(var i=0;i<rs.length;i++)if(rs[i].guruHp){no=rs[i].guruHp;break}
    if(no&&(!hp.value.trim()||hp.value===auto)){hp.value=no;auto=no}
  }
  se.addEventListener("input",opts);se.addEventListener("change",opts);
  gu.addEventListener("focus",opts);gu.addEventListener("input",fill);gu.addEventListener("change",fill);
  opts();
}
function pkSekOpts(){var seen={},o="";PKL.list.forEach(function(p){var k=String(p.sekolah||"").trim().toUpperCase();if(k&&!seen[k]){seen[k]=1;o+='<option value="'+esc(k)+'">'}});return o}
/* ---- Tab: Planning ---- */
function pkTabPlan(m,L){
  var ed=pkItem(pkS.edit);
  var h='<div class="c accent"><div class="section-title">'+ic("edit")+' '+(ed?'Ubah Rencana PKL':'Rencana PKL Baru')+'</div>'
   +'<label>Nama siswa / mahasiswa *</label><input id="pkNama" class="caps" autocomplete="off" placeholder="Nama lengkap" value="'+esc(ed?ed.nama:"")+'">'
   +'<div class="g"><div><label>Sekolah / Kampus *</label><input id="pkSek" class="caps" list="pkSekList" autocomplete="off" placeholder="Asal sekolah" value="'+esc(ed?ed.sekolah:"")+'"><datalist id="pkSekList">'+pkSekOpts()+'</datalist></div>'
   +'<div><label>Jurusan</label><input id="pkJur" class="caps" autocomplete="off" placeholder="Jurusan" value="'+esc(ed?ed.jurusan||"":"")+'"></div></div>'
   +'<label>Ditempatkan di bagian</label><input id="pkBag" class="caps" autocomplete="off" placeholder="Service / Sparepart / Admin" value="'+esc(ed?ed.bagian||"":"")+'">'
   +'<div class="g"><div><label>Guru pembimbing (opsional)</label><input id="pkGuru" class="caps" list="pkGuruList" autocomplete="off" placeholder="Nama guru" value="'+esc(ed?ed.guru||"":"")+'"><datalist id="pkGuruList"></datalist></div>'
   +'<div><label>No. WA guru (opsional)</label><input id="pkGuruHp" inputmode="tel" autocomplete="off" placeholder="08xxxxxxxxxx" value="'+esc(ed?ed.guruHp||"":"")+'"></div></div>'
   +'<div class="g"><div><label>Mulai *</label><input id="pkMul" type="date" value="'+esc(ed?ed.mulai:"")+'"></div>'
   +'<div><label>Selesai *</label><input id="pkSel" type="date" value="'+esc(ed?ed.selesai:"")+'"></div></div>'
   +'<label>No. HP (opsional)</label><input id="pkHp" inputmode="tel" autocomplete="off" placeholder="08xxxxxxxxxx" value="'+esc(ed?ed.hp||"":"")+'">'
   +'<button class="b" id="pkSave" type="button" style="margin-top:12px">'+(ed?'Simpan Perubahan':'Simpan Planning')+'</button>'
   +(ed?'<button class="b o" id="pkCancel" type="button" style="margin-top:8px">Batal</button>':'')+'</div>';
  h+=pkInfo(L);
  h+='<div class="c accent"><div class="section-title">'+ic("clip")+' Menunggu ACC ('+L.plan.length+')</div>';
  if(!L.plan.length)h+='<div class="sub" style="margin:0">Belum ada rencana PKL yang menunggu ACC.</div>';
  L.plan.forEach(function(p){
    h+=pkCard(p,"Menunggu ACC",(ADM?pkBtn("acc",p.id,"ACC",true)+pkBtn("tolak",p.id,"Tolak"):'')+pkBtn("ubah",p.id,"Ubah")+pkBtn("hapus",p.id,"Hapus"),ADM?'':'<div class="sub" style="margin:6px 0 0">Menunggu ACC dari admin.</div>');
  });
  h+='</div>';
  if(L.akan.length){
    var t0=tYMD(new Date());
    h+='<div class="c accent"><div class="section-title">'+ic("check")+' Sudah ACC, menunggu tanggal mulai ('+L.akan.length+')</div>';
    L.akan.forEach(function(p){
      h+=pkCard(p,"Mulai "+esc(fmtD(p.mulai)),pkBtn("ubah",p.id,"Ubah")+(ADM?pkBtn("batal",p.id,"Batalkan ACC"):'')+(canDel()?pkBtn("hapus",p.id,"Hapus"):''),'<div class="sub" style="margin:6px 0 0">Mulai '+(pkDays(t0,p.mulai)-1)+' hari lagi. Otomatis pindah ke PKL Berlangsung saat tanggal mulai tiba.</div>');
    });
    h+='</div>';
  }
  if(L.tolak.length){
    h+='<div class="c"><div class="section-title">'+ic("x")+' Ditolak ('+L.tolak.length+')</div>';
    L.tolak.forEach(function(p){h+=pkCard(p,"Ditolak",(ADM?pkBtn("balik",p.id,"Kembalikan ke Planning"):'')+pkBtn("hapus",p.id,"Hapus"))});
    h+='</div>';
  }
  m.innerHTML=h;
  pkCalDraw(L);
  ["pkNama","pkSek","pkJur","pkBag","pkGuru"].forEach(function(id){capsInput($(id))});
  pkGuruBind();
  $("pkSave").onclick=function(){
    var nama=$("pkNama").value.trim().toUpperCase(),sek=$("pkSek").value.trim().toUpperCase(),mul=$("pkMul").value,sel=$("pkSel").value;
    if(!nama){toast("Isi nama");return}
    if(!sek){toast("Isi sekolah / kampus");return}
    if(!mul||!sel){toast("Isi tanggal mulai dan selesai");return}
    if(sel<mul){toast("Tanggal selesai tidak boleh sebelum tanggal mulai");return}
    var gu=$("pkGuru").value.trim().toUpperCase(),guHp=$("pkGuruHp").value.trim();
    if(guHp&&pkWa(guHp).replace(/^62/,"").length<8){toast("Nomor WA guru tidak valid");return}
    var o={guru:gu,guruHp:guHp,nama:nama,sekolah:sek,jurusan:$("pkJur").value.trim().toUpperCase(),bagian:$("pkBag").value.trim().toUpperCase(),mulai:mul,selesai:sel,hp:$("pkHp").value.trim()};
    if(ed){for(var k in o)ed[k]=o[k];toast("Perubahan disimpan")}
    else{o.id=pkId();o.status="plan";o.dibuat=new Date().toISOString();PKL.list.push(o);toast("Rencana PKL disimpan, menunggu ACC")}
    pkS.edit="";if(pkS.back){pkS.tab=pkS.back;pkS.back=""}pkSv();pkRender();
  };
  if(ed)$("pkCancel").onclick=function(){pkS.edit="";if(pkS.back){pkS.tab=pkS.back;pkS.back=""}pkRender()};
  pkBind(m);
}

/* ---- Tab: PKL Berlangsung ---- */
function pkTabJalan(m,L){
  var t=tYMD(new Date());
  var h='<div class="c accent"><div class="section-title">'+ic("user")+' PKL Berlangsung ('+L.jalan.length+')</div>';
  if(!L.jalan.length)h+='<div class="sub" style="margin:0">Belum ada PKL yang berlangsung. Siswa yang sudah di-ACC muncul di sini saat tanggal mulainya tiba.</div>';
  L.jalan.forEach(function(p){
    var w=pkWaktu(p,t),badge,prog="";
    if(w==="jalan"){
      var ke=pkDays(p.mulai,t),tot=pkDays(p.mulai,p.selesai);
      badge="Berlangsung";
      prog='<div class="sub" style="margin:6px 0 0">Hari ke-'+ke+' dari '+tot+' \u00b7 sisa '+(tot-ke)+' hari</div>';
    }else{
      badge="Mulai "+esc(fmtD(p.mulai));
      prog='<div class="sub" style="margin:6px 0 0">Mulai '+(pkDays(t,p.mulai)-1)+' hari lagi</div>';
    }
    h+=pkCard(p,badge,pkBtn("absen",p.id,"Absensi",true)+pkBtn("ubah",p.id,"Ubah")+(ADM?pkBtn("selesai",p.id,"Selesai"):'')+(canDel()?pkBtn("hapus",p.id,"Hapus"):''),prog+'<div class="sub" style="margin:6px 0 0"><b>'+esc(pkCntTxt(pkCount(p.id)))+'</b></div>');
  });
  h+='</div>';
  m.innerHTML=h;
  pkBind(m);
}

/* ---- Selfie + lokasi untuk absen masuk (foto disimpan di IndexedDB perangkat ini) ---- */
/* Tanggal percobaan: absen masuk di tanggal ini selalu dicatat jam 08:00. Absen asli mulai 2026-12-01 (pakai jam sebenarnya). */
var PK_TRIAL_TGL="2026-11-30",PK_TRIAL_JAM="08:00";
var pkDbP=null;
function pkDb(){
  if(!pkDbP)pkDbP=new Promise(function(ok,no){
    var q=indexedDB.open("pklFoto",1);
    q.onupgradeneeded=function(){q.result.createObjectStore("f")};
    q.onsuccess=function(){ok(q.result)};q.onerror=function(){no(q.error)};
  });
  return pkDbP;
}
function pkPut(k,v){return pkDb().then(function(db){return new Promise(function(ok,no){var t=db.transaction("f","readwrite");t.objectStore("f").put(v,k);t.oncomplete=ok;t.onerror=function(){no(t.error)}})})}
function pkGet(k){return pkDb().then(function(db){return new Promise(function(ok,no){var q=db.transaction("f").objectStore("f").get(k);q.onsuccess=function(){ok(q.result||"")};q.onerror=function(){no(q.error)}})})}
function pkMap(l){return l?"https://maps.google.com/?q="+l.split(",").slice(0,2).join(","):""}
function pkCapture(p,label,cb){
  var box=document.createElement("div"),stream=null,loc=null,err=false;
  box.className="pkcam";
  box.innerHTML='<div class="pkcw"><b>'+esc(label)+' \u00b7 '+esc(p.nama)+'</b><video playsinline muted autoplay></video>'
   +'<div class="sub pkcs" style="margin:8px 0"></div>'
   +'<div class="pka"><button type="button" class="b" data-c="snap"></button><button type="button" class="b o" data-c="x">Batal</button></div>'
   +'<input type="file" accept="image/*" capture="user" class="hide"></div>';
  document.body.appendChild(box);
  var vid=box.querySelector("video"),btn=box.querySelector("[data-c=snap]"),msg=box.querySelector(".pkcs"),fi=box.querySelector("input");
  function close(){if(stream)stream.getTracks().forEach(function(t){t.stop()});box.remove()}
  function upd(){btn.disabled=!loc&&!err;btn.textContent=loc?"Ambil foto":err?"Coba lagi lokasi":"Mengambil lokasi\u2026"}
  function gps(){
    loc=null;err=false;msg.textContent="Mengambil lokasi\u2026";upd();
    if(!navigator.geolocation){err=true;msg.textContent="Perangkat tidak mendukung lokasi.";upd();return}
    navigator.geolocation.getCurrentPosition(function(g){
      loc=g.coords;msg.textContent="Lokasi didapat \u00b7 akurasi \u00b1"+Math.round(g.coords.accuracy)+" m";upd();
    },function(e){
      err=true;msg.textContent=e.code===1?"Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser, lalu coba lagi.":"Lokasi belum didapat. Pastikan GPS aktif, lalu coba lagi.";upd();
    },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  }
  function done(srcEl,w,h){
    var c=document.createElement("canvas"),W=480,H=Math.round(W*h/w),x,d=new Date();
    c.width=W;c.height=H;x=c.getContext("2d");x.drawImage(srcEl,0,0,W,H);
    var ll=loc.latitude.toFixed(6)+","+loc.longitude.toFixed(6),acc=Math.round(loc.accuracy);
    x.fillStyle="rgba(0,0,0,.55)";x.fillRect(0,H-44,W,44);x.fillStyle="#fff";
    x.font="bold 14px sans-serif";x.fillText(p.nama+" \u00b7 "+tYMD(d)+" "+pkNow(),10,H-26);
    x.font="13px sans-serif";x.fillText(ll.replace(",",", ")+" (\u00b1"+acc+" m)",10,H-9);
    var img=c.toDataURL("image/jpeg",.7);close();cb(img,ll+","+acc);
  }
  btn.onclick=function(){
    if(!loc){gps();return}
    if(stream&&vid.videoWidth)done(vid,vid.videoWidth,vid.videoHeight);else fi.click();
  };
  fi.onchange=function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    var im=new Image();im.onload=function(){done(im,im.naturalWidth,im.naturalHeight)};im.src=URL.createObjectURL(f);
  };
  box.querySelector("[data-c=x]").onclick=close;
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
    navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false}).then(function(s){stream=s;vid.srcObject=s}).catch(function(){vid.style.display="none"});
  }else vid.style.display="none";
  gps();
}
function pkProof(r){
  var l=r.lin,fid=pkFid(r.furl);if(!l&&!r.furl)return"";
  var exp=r.ft&&Date.now()-r.ft>=1728e5;
  return '<div class="pkp"><div>'+(exp?'<span class="sub">Foto dihapus otomatis (lewat 2 hari)</span>':'<img class="pkph" data-ph="'+esc(r.id+":in")+'"'+(fid?' data-fu="'+esc("https://drive.google.com/thumbnail?id="+fid+"&sz=w480")+'" data-fu2="'+esc("https://lh3.googleusercontent.com/d/"+fid+"=w480")+'"':'')+' referrerpolicy="no-referrer" alt="">')+'Masuk '+esc(pkJam(r))+(r.fq&&!exp?' \u00b7 menunggu upload':'')+'<br>'
   +(r.furl&&!exp?'<a href="'+esc(r.furl)+'" target="_blank" rel="noopener">Foto di Drive</a>'+(l?' \u00b7 ':''):'')+(l?'<a href="'+esc(pkMap(l))+'" target="_blank" rel="noopener">Lihat lokasi</a>':'')+'</div></div>';
}
/* upload foto ke Google Drive lewat Apps Script; foto di Drive dihapus otomatis setelah 2 hari oleh trigger di script */
function pkUp(r,img){
  var p=pkItem(r.pkl);if(!r||!SHEET_ON||!navigator.onLine)return;
  fetch(OPL_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({token:OPL_TOKEN,pklFoto:1,id:r.id,tgl:r.tgl,nama:p?p.nama:"",img:img})})
   .then(function(x){return x.json()}).then(function(res){if(res&&res.ok){r.fq="";r.furl=res.url||"";pkSv();if(!$("vpkl").classList.contains("hide"))pkRender()}}).catch(function(){});
}
function pkUpRetry(){PKL.abs.forEach(function(r){if(r.fq&&r.ft&&Date.now()-r.ft<1728e5)pkGet(r.id+":in").then(function(img){if(img)pkUp(r,img)}).catch(function(){})})}
function pkPurge(){
  var now=Date.now(),ch=false;
  PKL.abs.forEach(function(r){if(r.ft&&now-r.ft>=1728e5&&(r.fq||r.furl)){r.fq="";r.furl="";ch=true}});
  pkDb().then(function(db){var s=db.transaction("f","readwrite").objectStore("f");s.openCursor().onsuccess=function(e){
    var c=e.target.result;if(!c)return;var k=String(c.key),id=k.split(":")[0],r=null;
    PKL.abs.forEach(function(x){if(x.id===id)r=x});
    if(/:out$/.test(k)||(r&&(!r.ft||now-r.ft>=1728e5)))c.delete();
    c.continue();
  }}).catch(function(){});
  if(ch)pkSv();
}
window.addEventListener("online",pkUpRetry);
setTimeout(function(){pkPurge();pkUpRetry()},3000);

/* ---- Generator PDF sederhana (tanpa library, font Helvetica bawaan PDF) ---- */
var PDFW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function pdfClean(s){return String(s==null?"":s).replace(/[\u00b7\u2022\u2013\u2014]/g,"-").replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[^\x20-\x7e]/g,"?")}
function pdfW(s,sz,b){var w=0;for(var i=0;i<s.length;i++)w+=PDFW[s.charCodeAt(i)-32]||556;return w*sz/1000*(b?1.06:1)}
function pdfFit(s,sz,b,max){s=pdfClean(s);if(pdfW(s,sz,b)<=max)return s;while(s.length>1&&pdfW(s+"..",sz,b)>max)s=s.slice(0,-1);return s+".."}
function pdfEsc(s){return s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")}
function PdfDoc(){
  var W=595,H=842,M=40,pages=[],cur=null,self=this;
  self.M=M;self.y=0;self.n=function(){return pages.length};
  self.page=function(){cur=[];pages.push(cur);self.y=H-M};
  self.text=function(x,y,s,sz,b,g){cur.push((g||0)+" g BT /F"+(b?2:1)+" "+sz+" Tf "+x.toFixed(2)+" "+y.toFixed(2)+" Td ("+pdfEsc(pdfClean(s))+") Tj ET")};
  self.rect=function(x,y,w,h,g){cur.push(g+" g "+x.toFixed(2)+" "+y.toFixed(2)+" "+w.toFixed(2)+" "+h.toFixed(2)+" re f")};
  self.footer=function(left){for(var i=0;i<pages.length;i++){cur=pages[i];self.text(M,22,left,8,0,.45);var t="Hal "+(i+1)+"/"+pages.length;self.text(W-M-pdfW(t,8),22,t,8,0,.45)}};
  self.build=function(){
    var n=pages.length,objs=[],kids=[],i;
    for(i=0;i<n;i++)kids.push((5+i*2)+" 0 R");
    objs[1]="<< /Type /Catalog /Pages 2 0 R >>";
    objs[2]="<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>";
    objs[3]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
    objs[4]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
    for(i=0;i<n;i++){
      var st=pages[i].join("\n");
      objs[5+i*2]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+(6+i*2)+" 0 R >>";
      objs[6+i*2]="<< /Length "+st.length+" >>\nstream\n"+st+"\nendstream";
    }
    var out="%PDF-1.4\n",offs=[];
    for(i=1;i<objs.length;i++){offs[i]=out.length;out+=i+" 0 obj\n"+objs[i]+"\nendobj\n"}
    var xr=out.length;out+="xref\n0 "+objs.length+"\n0000000000 65535 f \n";
    for(i=1;i<objs.length;i++)out+=("0000000000"+offs[i]).slice(-10)+" 00000 n \n";
    out+="trailer\n<< /Size "+objs.length+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF";
    var u=new Uint8Array(out.length);for(i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;
    return new Blob([u],{type:"application/pdf"});
  };
}
/* satu baris tabel; vals = teks per kolom, cols = [{w,r}] (r = rata kanan) */
function pdfRow(d,cols,vals,sz,b,fill){
  var rh=sz+7,x=d.M,i,s,tx;
  if(fill!=null)d.rect(d.M,d.y-rh,515,rh,fill);
  for(i=0;i<cols.length;i++){
    s=pdfFit(vals[i],sz,b,cols[i].w-6);tx=x+3;
    if(cols[i].r)tx=x+cols[i].w-3-pdfW(s,sz,b);
    d.text(tx,d.y-rh+4,s,sz,b);x+=cols[i].w;
  }
  d.y-=rh;d.rect(d.M,d.y,515,.4,.8);
}
function pdfTable(d,cols,head,rows,sz){
  var rh=sz+7;
  if(d.y-rh*2<d.M+10)d.page();
  pdfRow(d,cols,head,sz,1,.9);
  rows.forEach(function(r){
    if(d.y-rh<d.M+10){d.page();pdfRow(d,cols,head,sz,1,.9)}
    pdfRow(d,cols,r,sz,0);
  });
}
function pdfD(s){var p=s.split("-");return p[2]+"/"+p[1]+"/"+p[0]}
function pdfDay(s){return ["Min","Sen","Sel","Rab","Kam","Jum","Sab"][new Date(s+"T00:00:00").getDay()]+", "+pdfD(s)}
function pdfLoc(l){
  if(!l)return"-";var p=String(l).split(",");if(p.length<2)return"-";
  return (+p[0]).toFixed(5)+", "+(+p[1]).toFixed(5)+(p[2]?" (+/-"+p[2]+" m)":"");
}
/* Rekap absensi PKL -> file PDF. sch = nama sekolah ("" = semua sekolah) */
function pkPdf(bln,sch){
  var bs=bln+"-01",be=bln+"-31",key=function(p){return p.sekolah||"-"};
  var all=PKL.list.filter(function(p){return p.status==="acc"&&p.mulai<=be&&p.selesai>=bs&&(!sch||key(p)===sch)}).sort(pkSort);
  if(!all.length){toast("Tidak ada siswa PKL untuk diunduh");return}
  var schs=[];all.forEach(function(p){if(schs.indexOf(key(p))<0)schs.push(key(p))});schs.sort();
  var d=new PdfDoc(),mn=lpMonthName(bln);
  d.page();
  d.text(d.M,d.y-14,"REKAP ABSENSI PKL",16,1);d.y-=20;
  d.text(d.M,d.y-10,"Daihatsu Astrido Rejeki",9,0,.4);d.y-=24;
  d.text(d.M,d.y-10,"Bulan: "+mn,10);d.y-=14;
  d.text(d.M,d.y-10,"Sekolah: "+(sch||"Semua sekolah")+"  ("+all.length+" siswa PKL)",10);d.y-=14;
  d.text(d.M,d.y-10,"Dicetak: "+pdfD(tYMD(new Date()))+" "+pkNow(),9,0,.4);d.y-=26;
  var cs=[{w:24},{w:125},{w:80},{w:95},{w:28,r:1},{w:28,r:1},{w:28,r:1},{w:28,r:1},{w:35,r:1},{w:44,r:1}];
  var cd=[{w:110},{w:90},{w:80},{w:235}];
  schs.forEach(function(sk,si){
    var ps=all.filter(function(p){return key(p)===sk});
    if(si>0)d.page();
    if(d.y<d.M+90)d.page();
    d.text(d.M,d.y-12,sk,12,1);d.y-=22;
    var rows=ps.map(function(p,i){
      var c=pkCount(p.id,bln),tt=c.H+c.I+c.S+c.A;
      return [String(i+1),p.nama,p.bagian||"-",pdfD(p.mulai)+" - "+pdfD(p.selesai),String(c.H),String(c.I),String(c.S),String(c.A),String(c.T),tt?Math.round(c.H/tt*100)+"%":"-"];
    });
    pdfTable(d,cs,["No","Nama","Bagian","Periode PKL","H","I","S","A","Telat","% hadir"],rows,8);
    d.y-=16;
    ps.forEach(function(p){
      if(d.y<d.M+70)d.page();
      d.text(d.M,d.y-10,"Detail harian: "+p.nama+(p.bagian?" ("+p.bagian+")":""),9.5,1);d.y-=14;
      if(p.guru||p.guruHp){d.text(d.M,d.y-8,"Guru pembimbing: "+(p.guru||"-")+(p.guruHp?"  |  WA: "+p.guruHp:""),8,0,.35);d.y-=14}else d.y-=4;
      var recs=PKL.abs.filter(function(a){return a.pkl===p.id&&a.tgl.slice(0,7)===bln&&a.st}).sort(function(x,y){return x.tgl<y.tgl?-1:1});
      if(!recs.length){d.text(d.M+3,d.y-8,"Belum ada absensi di bulan ini.",8,0,.45);d.y-=20;return}
      pdfTable(d,cd,["Tanggal","Status","Jam masuk","Lokasi / Keterangan"],recs.map(function(a){
        return [pdfDay(a.tgl),PK_ST[a.st]||a.st,(pkJam(a)||"-")+(pkLate(a)?" (Telat)":""),a.st==="H"?pdfLoc(a.lin):(a.ket||"-")];
      }),8);
      d.y-=16;
    });
  });
  d.footer("Rekap Absensi PKL - "+mn);
  var fn="absensi-pkl-"+bln+(sch?"-"+sch.replace(/[^A-Za-z0-9]+/g,"-").replace(/^-|-$/g,"").toLowerCase():"-semua-sekolah")+".pdf";
  oplDl(d.build(),fn);toast("PDF diunduh");
}
/* ---- Tab: Absensi ---- */
function pkActiveOn(tgl){return PKL.list.filter(function(p){return p.status==="acc"&&tgl>=p.mulai&&tgl<=p.selesai}).sort(pkSort)}
/* ---- Isi absensi otomatis untuk peserta yang belum terekam sejak awal PKL (sekali, setelah konfirmasi admin) ---- */
var PK_BF_NAMA=["bagus","abdul"],PK_BF_START="2026-11-03",PK_BF_END="2026-11-30",PK_BF_JAM="07:30",PK_BF_IZIN=21,pkBfAsk=0;
function pkBfDates(p){
  var out=[],e=p.selesai<PK_BF_END?p.selesai:PK_BF_END,a=p.mulai>PK_BF_START?p.mulai:PK_BF_START;
  if(!p.mulai||a>e)return out;
  var d=pkYD(a),end=pkYD(e);
  for(;d<=end;d.setDate(d.getDate()+1)){if(d.getDay()===0)continue;out.push(tYMD(d))}   /* Senin-Sabtu */
  return out;
}
function pkBackfill(){
  if(pkBfAsk||!canDel()||$("vpkl").classList.contains("hide"))return;
  var cand=PKL.list.filter(function(p){
    var n=String(p.nama||"").toLowerCase();
    return p.status==="acc"&&p.bf!==3&&PK_BF_NAMA.some(function(k){return n.indexOf(k)>-1})&&pkBfDates(p).length;
  });
  if(!cand.length)return;
  pkBfAsk=1;
  var info=cand.map(function(p){var ds=pkBfDates(p);return "- "+p.nama+": "+fmtD(ds[0])+" s/d "+fmtD(ds[ds.length-1])+" ("+ds.length+" hari)"}).join("\n");
  if(!confirm("Isi absensi otomatis untuk peserta yang belum terekam?\n\n"+info+"\n\nSenin-Sabtu dianggap masuk jam "+PK_BF_JAM+"; tanggal "+PK_BF_IZIN+" dianggap Izin. Data yang sudah ada di tanggal tersebut akan ditimpa."))return;
  cand.forEach(function(p){
    pkBfDates(p).forEach(function(tg){
      var izin=+tg.slice(8)===PK_BF_IZIN,r=pkRec(p.id,tg);
      if(!r){r={id:"bf"+p.id+"_"+tg.replace(/-/g,""),pkl:p.id,tgl:tg};PKL.abs.push(r)}
      else{delete r.lin;delete r.ft;delete r.fq;delete r.furl;delete r.ket}   /* timpa data yang sudah ada */
      r.st=izin?"I":"H";r.in=izin?"":PK_BF_JAM;r.out="";
      if(izin)r.ket="Izin";
    });
    p.bf=3;
  });
  pkSv(true);toast("Absensi otomatis terisi");
  if(!$("vpkl").classList.contains("hide"))pkRender();
}
/* ---- Alpa otomatis: sampai jam 16:00 belum absen (tidak ada status Hadir/Izin/Sakit) = Alpa. Berlaku mulai PK_ALPA_START, Senin-Sabtu ---- */
var PK_ALPA_JAM="16:00",PK_ALPA_START="2026-12-01",PK_ALPA_KET="Tidak absen sampai jam 16:00 (otomatis)";
function pkAlpaDates(p,today,now){
  var out=[],a=p.mulai>PK_ALPA_START?p.mulai:PK_ALPA_START,e=p.selesai<today?p.selesai:today;
  if(!p.mulai||a>e)return out;
  var d=pkYD(a),end=pkYD(e);
  for(;d<=end;d.setDate(d.getDate()+1)){
    if(d.getDay()===0)continue;
    var tg=tYMD(d);
    if(tg===today&&now<PK_ALPA_JAM)continue;     /* hari ini baru dihitung setelah jam 16:00 */
    out.push(tg);
  }
  return out;
}
/* apply=false: hanya hitung yang kurang; apply=true: isi sebagai Alpa. Id tetap (al+id+tanggal) supaya tidak dobel antar perangkat */
function pkAlpaScan(apply){
  var today=tYMD(new Date()),now=pkNow(),n=0;
  PKL.list.forEach(function(p){
    if(p.status!=="acc"||p.done)return;
    pkAlpaDates(p,today,now).forEach(function(tg){
      var r=pkRec(p.id,tg);
      if(r&&(r.st||pkJam(r)))return;
      n++;if(!apply)return;
      if(!r){r={id:"al"+p.id+"_"+tg.replace(/-/g,""),pkl:p.id,tgl:tg};PKL.abs.push(r)}
      r.st="A";r.in="";r.out="";r.lin="";r.ket=PK_ALPA_KET;r.auto=1;
    });
  });
  return n;
}
function pkAutoAlpa(){
  if(!pkAlpaScan(true))return;
  pkSv(true);
  if($("vpkl")&&!$("vpkl").classList.contains("hide"))pkRender();
}
/* cek tiap menit (dan saat aplikasi dibuka): kalau ada yang kurang, sinkron dulu agar absen dari perangkat lain ikut terambil sebelum diisi Alpa */
function pkAlpaTick(){
  if(document.hidden||typeof perm!=="function"||!perm("pkl"))return;
  if(!pkAlpaScan(false))return;
  if(!SHEET_ON)pkAutoAlpa();else pkSync();
}
setInterval(pkAlpaTick,60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)setTimeout(pkAlpaTick,1500)});
function pkDetCard(pid,bln){
  var p=pid?pkItem(pid):null;if(!p)return"";
  var today=tYMD(new Date()),y=+bln.slice(0,4),mo=+bln.slice(5,7),n=new Date(y,mo,0).getDate();
  var lead=(new Date(y,mo-1,1).getDay()+6)%7,g="",sel=pkS.detDay||"";
  ["Sen","Sel","Rab","Kam","Jum","Sab","Min"].forEach(function(x){g+='<div class="hd">'+x+'</div>'});
  for(var k=0;k<lead;k++)g+='<div class="sp"></div>';
  for(var d=1;d<=n;d++){
    var tg=bln+"-"+("0"+d).slice(-2),r=pkRec(p.id,tg),dow=new Date(y,mo-1,d).getDay();
    var inP=tg>=p.mulai&&tg<=p.selesai,cls="dc",sm="";
    if(!inP){cls+=" off"}
    else if(r&&r.st==="H"){cls+=" h";sm=pkJam(r)?'<small'+(pkLate(r)?' class="tl"':'')+'>'+esc(pkJam(r))+'</small>':'<small>Hadir</small>'}
    else if(r&&r.st){cls+=" "+r.st.toLowerCase();sm='<small>'+esc(PK_ST[r.st])+'</small>'}
    else if(tg<=today&&dow!==0){cls+=" no";sm='<small>\u2013</small>'}
    if(tg===today)cls+=" today";
    if(tg===sel)cls+=" sel";
    g+='<button type="button" class="'+cls+'"'+(inP?' data-cal="'+tg+'"':' disabled')+'><b>'+d+'</b>'+sm+'</button>';
  }
  var pn="";
  if(sel&&sel.slice(0,7)===bln){
    var r2=pkRec(p.id,sel),dw=new Date(sel+"T00:00:00").getDay(),badge,sub="";
    if(r2&&r2.st==="H"){
      badge='<span class="pkb ontime">Hadir</span> '+pkLateTag(r2);
      sub=(pkJam(r2)?'Masuk <b>'+esc(pkJam(r2))+'</b>':'Jam masuk belum diisi')+(r2.lin?' \u00b7 <a href="'+esc(pkMap(r2.lin))+'" target="_blank" rel="noopener">Lihat lokasi</a>':'');
    }else if(r2&&r2.st){
      badge='<span class="pkb '+(r2.st==="A"?'late':'warn')+'">'+esc(PK_ST[r2.st])+'</span>';
      sub='Keterangan: '+(r2.ket?esc(r2.ket):'<i>belum diisi</i>');
    }else{
      badge='<span class="pkb">Belum diabsen</span>';sub='Admin perlu menginput status kehadiran.';
    }
    pn='<div class="pkc" style="margin-top:12px"><div class="pkh"><b>'+PK_HR[dw]+', '+esc(fmtD(sel))+'</b></div>'
      +'<div style="margin-top:6px">'+badge+'</div><div class="sub" style="margin:6px 0 0">'+sub+'</div>'
      +'<button type="button" class="b o" data-go="'+sel+'" style="margin-top:10px">'+(r2&&r2.st?'Ubah status':'Input status')+'</button></div>';
  }else pn='<div class="sub" style="margin:10px 0 0">Ketuk tanggal untuk melihat keterangan atau mengubah status.</div>';
  return '<div class="c accent" id="pkDet"><div class="section-title">'+ic("user")+' Detail Absensi</div>'
   +'<div><b>'+esc(p.nama)+'</b></div><div class="sub" style="margin:2px 0 0">'+esc(p.sekolah)+(p.bagian?' \u00b7 '+esc(p.bagian):'')+' \u00b7 '+esc(lpMonthName(bln))+'</div>'
   +'<div class="sub" style="margin:6px 0 0"><b>'+esc(pkCntTxt(pkCount(p.id,bln)))+'</b></div>'
   +'<div class="pkdc">'+g+'</div>'
   +'<div class="pkleg"><span><i style="background:rgba(34,197,94,.3);border-color:#22c55e"></i>Hadir (jam masuk)</span><span><i style="background:rgba(59,130,246,.3);border-color:#3b82f6"></i>Izin</span><span><i style="background:rgba(245,158,11,.3);border-color:#f59e0b"></i>Sakit</span><span><i style="background:rgba(239,68,68,.3);border-color:#ef4444"></i>Alpa</span><span><i style="border-style:dashed;border-color:var(--mu)"></i>Belum diabsen</span><span style="color:#dc2626">Jam merah = telat</span></div>'
   +pn
   +'<button type="button" class="b o" id="pkDetX" style="margin-top:12px">Tutup detail</button></div>';
}
/* form keterangan untuk status Izin / Sakit / Alpa */
function pkKet(p,k,tg,cur,cb,onDel){
  var box=document.createElement("div"),ph={I:"Contoh: acara keluarga, ada surat izin dari sekolah",S:"Contoh: demam, ada surat dokter",A:"Contoh: tanpa kabar"};
  box.className="pkcam";
  box.innerHTML='<div class="pkcw"><b>'+esc(PK_ST[k])+' \u00b7 '+esc(p.nama)+'</b><div class="sub" style="margin:4px 0 0">'+esc(fmtD(tg))+'</div>'
   +'<label style="margin-top:10px">Keterangan '+esc(PK_ST[k]).toLowerCase()+' *</label><textarea maxlength="300" placeholder="'+esc(ph[k])+'"></textarea>'
   +'<div class="pka"><button type="button" class="b" data-c="ok">Simpan</button><button type="button" class="b o" data-c="x">Batal</button>'+(onDel?'<button type="button" class="b o" data-c="del">Hapus status</button>':'')+'</div></div>';
  document.body.appendChild(box);
  var ta=box.querySelector("textarea");ta.value=cur||"";
  function close(){box.remove()}
  box.querySelector("[data-c=x]").onclick=close;
  box.querySelector("[data-c=ok]").onclick=function(){
    var v=ta.value.trim();
    if(!v){toast("Isi keterangan dulu");ta.focus();return}
    close();cb(v);
  };
  var dl=box.querySelector("[data-c=del]");
  if(dl)dl.onclick=function(){if(!confirm("Hapus status "+PK_ST[k]+" tanggal "+fmtD(tg)+"?"))return;close();onDel()};
  setTimeout(function(){ta.focus()},50);
}
function pkTabAbs(m){
  pkPurge();
  var today=tYMD(new Date());
  if(!pkS.tglA)pkS.tglA=today;
  if(!pkS.bln)pkS.bln=today.slice(0,7);
  var tg=pkS.tglA,act=pkActiveOn(tg);
  var h='<div class="c accent"><div class="section-title">'+ic("check")+' Absensi PKL</div>'
   +'<label>Tanggal</label><input id="pkAbsTgl" type="date" value="'+esc(tg)+'">'
   +'<div class="sub" style="margin:8px 0 0">'+(tg===today?'Hari ini':esc(fmtD(tg)))+' \u00b7 '+act.length+' peserta PKL aktif. Perubahan tersimpan otomatis. Peserta yang belum absen sampai jam 16:00 otomatis dianggap Alpa. Absen selfie dilakukan peserta lewat halaman absen mereka; foto disimpan di Google Drive dan dihapus otomatis setelah 2 hari.</div></div>';
  if(!act.length)h+='<div class="c accent"><div class="sub" style="margin:0">Tidak ada peserta PKL yang aktif di tanggal ini.</div></div>';
  act.forEach(function(p){
    var r=pkRec(p.id,tg)||{},chips=["H","I","S","A"].map(function(k){
      return '<button type="button" class="'+(r.st===k?(k==="H"?'ok':'on'):'')+'" data-s="'+k+'" data-id="'+esc(p.id)+'">'+PK_ST[k]+'</button>';
    }).join("");
    h+='<div class="c accent"><div class="pkh"><b>'+esc(p.nama)+'</b><span class="pkb">'+(r.st?PK_ST[r.st]:'Belum diabsen')+'</span></div>'
     +'<div class="sub" style="margin:4px 0 10px">'+esc(p.sekolah)+(p.bagian?' \u00b7 '+esc(p.bagian):'')+'</div>'
     +'<div class="ch">'+chips+'</div>'
     +((r.st&&r.st!=="H")?'<div class="sub" style="margin:8px 0 0"><b>Keterangan:</b> '+(r.ket?esc(r.ket):'<i>belum diisi</i>')+' \u00b7 <a href="#" data-k="'+esc(p.id)+'">Ubah</a></div>':'')
     +(r.st==="H"?'<div class="sub" style="margin:10px 0 0">Jam masuk: <b>'+(pkJam(r)?esc(pkJam(r)):'-')+'</b> \u00b7 batas 08:00 '+pkLateTag(r)+'</div>':'')
     +pkProof(r)+'</div>';
  });
  /* rekap bulanan */
  var bln=pkS.bln,bs=bln+"-01",be=bln+"-31";
  var inMon=PKL.list.filter(function(p){return p.status==="acc"&&p.mulai<=be&&p.selesai>=bs}).sort(pkSort),schs=[];
  inMon.forEach(function(p){var k=p.sekolah||"-";if(schs.indexOf(k)<0)schs.push(k)});schs.sort();
  if(pkS.sch&&schs.indexOf(pkS.sch)<0)pkS.sch="";
  var rows=inMon.filter(function(p){return !pkS.sch||(p.sekolah||"-")===pkS.sch}).map(function(p){
    var c=pkCount(p.id,bln),tot=c.H+c.I+c.S+c.A;
    return '<tr><td><button type="button" class="pk-nm" data-det="'+esc(p.id)+'">'+esc(p.nama)+'</button></td><td class="nw">'+c.H+'</td><td class="nw">'+c.I+'</td><td class="nw">'+c.S+'</td><td class="nw">'+c.A+'</td><td class="nw">'+c.T+'</td><td class="nw">'+(tot?Math.round(c.H/tot*100)+'%':'-')+'</td></tr>';
  });
  h+='<div class="c accent"><div class="section-title">'+ic("cal")+' Rekap Absensi Bulanan</div>'
   +'<label>Bulan</label><input id="pkBln" type="month" value="'+esc(bln)+'">'
   +'<label style="margin-top:10px">Sekolah</label><select id="pkSch"><option value="">Semua sekolah</option>'+schs.map(function(k){return '<option value="'+esc(k)+'"'+(pkS.sch===k?' selected':'')+'>'+esc(k)+'</option>'}).join("")+'</select>'
   +'<div class="sub" style="margin:10px 0 0">Ketuk nama peserta untuk melihat detail absensi per hari.</div><div class="pkt" style="margin-top:8px">'+(rows.length?oplTbl(["Nama","Hadir","Izin","Sakit","Alpa","Telat","%"],rows):'<div class="sub" style="margin:0">Tidak ada peserta PKL di '+esc(lpMonthName(bln))+'.</div>')+'</div>'
   +(rows.length?'<button class="b o" id="pkPdfBtn" type="button" style="margin-top:12px">Download PDF</button>':'')+'</div>';
  h+=pkDetCard(pkS.det,bln);
  m.innerHTML=h;
  Array.prototype.forEach.call(m.querySelectorAll("img[data-ph]"),function(im){
    var fu=im.getAttribute("data-fu");
    var fu2=im.getAttribute("data-fu2"),tried=0;
    im.onerror=function(){if(fu2&&!tried&&im.src!==fu2){tried=1;im.src=fu2}else im.style.display="none"};
    pkGet(im.getAttribute("data-ph")).then(function(v){if(v)im.src=v;else if(fu)im.src=fu;else im.style.display="none"}).catch(function(){if(fu)im.src=fu;else im.style.display="none"});
  });
  $("pkAbsTgl").onchange=function(){pkS.tglA=this.value||today;pkRender()};
  $("pkBln").onchange=function(){pkS.bln=this.value||today.slice(0,7);pkS.det="";pkS.detDay="";pkRender()};
  $("pkSch").onchange=function(){pkS.sch=this.value;pkRender()};
  function save(pid,fn,rid){
    var r=pkRec(pid,tg);
    if(!r){r={id:rid||pkId(),pkl:pid,tgl:tg,st:"",in:"",out:""};PKL.abs.push(r)}
    fn(r);delete r.auto;
    if(!r.st&&!r.in){PKL.abs=PKL.abs.filter(function(x){return x!==r});pkTomb("abs:"+r.id)}
    pkSv();toast("Absensi tersimpan");pkRender();
  }
  Array.prototype.forEach.call(m.querySelectorAll("[data-s]"),function(b){
    b.onclick=function(){
      var k=b.getAttribute("data-s"),pid=b.getAttribute("data-id"),cr=pkRec(pid,tg),p=pkItem(pid);
      if(k==="I"||k==="S"||k==="A"){                           /* izin / sakit / alpa: wajib isi keterangan */
        var same=!!(cr&&cr.st===k);
        pkKet(p,k,tg,same?cr.ket:"",function(txt){
          save(pid,function(r){r.st=k;r.in="";r.lin="";r.ket=txt});
        },same?function(){save(pid,function(r){r.st="";r.in="";r.lin="";delete r.ket})}:null);
        return;
      }
      save(pid,function(r){
        if(r.st===k){r.st="";r.in="";r.lin="";delete r.ket}    /* ketuk Hadir lagi = hapus absensi hari itu */
        else{r.st=k;delete r.ket}
      });
    };
  });
  Array.prototype.forEach.call(m.querySelectorAll("[data-t]"),function(i){
    i.onchange=function(){
      var f=i.getAttribute("data-t"),v=i.value;
      save(i.getAttribute("data-id"),function(r){r[f]=v;if(v&&r.st!=="H")r.st="H";if(r.st==="H")delete r.ket});
    };
  });
  Array.prototype.forEach.call(m.querySelectorAll("[data-n]"),function(b){
    b.onclick=function(){
      if(tg!==today&&!confirm("Tanggal yang dipilih bukan hari ini. Tetap isi dengan jam sekarang?"))return;
      var f=b.getAttribute("data-n"),pid=b.getAttribute("data-id"),p=pkItem(pid);
      pkCapture(p,"Absen masuk",function(img,loc){
        var rid=(pkRec(pid,tg)||{}).id||pkId(),now=(tg===PK_TRIAL_TGL?PK_TRIAL_JAM:pkNow());
        pkPut(rid+":in",img).catch(function(){toast("Foto gagal disimpan, lokasi tetap tercatat")}).then(function(){
          save(pid,function(r){r.in=now;if(r.st!=="H")r.st="H";r.lin=loc;r.ft=Date.now();r.fq=1;r.furl=""},rid);
          var rr=pkRec(pid,tg);if(rr)pkUp(rr,img);
        });
      });
    };
  });
  Array.prototype.forEach.call(m.querySelectorAll("[data-det]"),function(b){
    b.onclick=function(){
      pkS.det=b.getAttribute("data-det");pkS.detDay="";pkRender();
      setTimeout(function(){var e=$("pkDet");if(e)e.scrollIntoView({behavior:"smooth",block:"start"})},60);
    };
  });
  Array.prototype.forEach.call(m.querySelectorAll("[data-cal]"),function(b){
    b.onclick=function(){var y=window.scrollY;pkS.detDay=b.getAttribute("data-cal");pkRender();window.scrollTo(0,y)};
  });
  var dx=$("pkDetX");if(dx)dx.onclick=function(){pkS.det="";pkRender()};
  Array.prototype.forEach.call(m.querySelectorAll("[data-go]"),function(b){
    b.onclick=function(){pkS.tglA=b.getAttribute("data-go");pkRender();window.scrollTo(0,0)};
  });
  Array.prototype.forEach.call(m.querySelectorAll("[data-k]"),function(a){
    a.onclick=function(e){
      e.preventDefault();
      var pid=a.getAttribute("data-k"),cr=pkRec(pid,tg),p=pkItem(pid);
      if(!cr||!cr.st||cr.st==="H")return;
      pkKet(p,cr.st,tg,cr.ket,function(txt){save(pid,function(r){r.ket=txt})},null);
    };
  });
  var cv=$("pkPdfBtn");
  if(cv)cv.onclick=function(){pkPdf(bln,pkS.sch||"")};
}

/* ---- Tab: Selesai ---- */
function pkTabSelesai(m,L){
  var h='<div class="c accent"><div class="section-title">'+ic("check")+' PKL Selesai ('+L.selesai.length+')</div>';
  if(!L.selesai.length)h+='<div class="sub" style="margin:0">Belum ada PKL yang selesai.</div>';
  L.selesai.forEach(function(p){
    h+=pkCard(p,"Selesai",pkBtn("ubah",p.id,"Ubah")+(ADM&&p.done?pkBtn("buka",p.id,"Aktifkan lagi"):'')+(ADM?pkBtn("hapus",p.id,"Hapus"):''),'<div class="sub" style="margin:6px 0 0"><b>Total absensi: '+esc(pkCntTxt(pkCount(p.id)))+'</b></div>');
  });
  h+='</div>';
  m.innerHTML=h;
  pkBind(m);
}

/* ---- Sinkron ke Google Sheet (sheet "PKL", Apps Script yang sama dengan estimasi dan OPL) ---- */
var PK_TYPES=["pkl","abs"],pkBusy=false,pkErr=false,pkLast=0,pkT=null;
function pkList(t){return t==="pkl"?PKL.list:PKL.abs}
function pkJ(r){var o={};for(var k in r)if(k!=="u")o[k]=r[k];return JSON.stringify(o)}
function pkTomb(key){PKL.del[key]=Date.now();delete PKL.syn[key]}
function pkDirty(){
  var out=[];
  PK_TYPES.forEach(function(t){pkList(t).forEach(function(r){var key=t+":"+r.id,j=pkJ(r);if(PKL.syn[key]!==j)out.push({t:t,r:r,key:key,j:j})})});
  return out;
}
function pkInd(){
  var el=$("pkSyncInd");if(!el)return;var t;
  if(!SHEET_ON)t="Sinkron Google Sheet mati";
  else if(!navigator.onLine)t="Offline \u00b7 data dikirim saat online";
  else if(pkErr)t="Gagal sinkron \u00b7 mencoba lagi otomatis";
  else if(pkBusy)t="Menyinkronkan\u2026";
  else if(pkLast){var d=new Date(pkLast);t="Tersinkron "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+" \u00b7 sheet \"PKL\""}
  else t="Menghubungkan\u2026";
  el.textContent=t;
}
function pkPull(){
  return fetch(OPL_URL+"?pkl=1&token="+encodeURIComponent(OPL_TOKEN)).then(function(r){return r.json()}).then(function(d){
    if(!d||!d.ok)throw new Error(d&&d.error||"?");
    var first=!PKL.synced,changed=false;
    (d.rows||[]).forEach(function(rr){
      var key=String(rr.key),p=key.split(":"),t=p[0],id=p.slice(1).join(":"),u=Number(rr.u)||0;
      if(PK_TYPES.indexOf(t)<0||!id)return;
      var arr=pkList(t),idx=-1;
      for(var i=0;i<arr.length;i++)if(arr[i].id===id){idx=i;break}
      var loc=idx>-1?arr[idx]:null;
      if(Number(rr.del)){
        if(loc&&(first||(loc.u||0)<=u)){arr.splice(idx,1);delete PKL.syn[key];changed=true}
        return;
      }
      var r;try{r=JSON.parse(rr.json)}catch(e){return}
      if(PKL.del[key]&&PKL.del[key]>=u)return;
      if(!loc){r.u=u;arr.push(r);PKL.syn[key]=pkJ(r);changed=true;return}
      var clean=PKL.syn[key]===pkJ(loc);
      if(first||(u>(loc.u||0)&&clean)){
        for(var k in loc)delete loc[k];
        for(var k2 in r)loc[k2]=r[k2];
        loc.u=u;PKL.syn[key]=pkJ(loc);changed=true;
      }
    });
    PKL.synced=1;pkSv(true);
    if(changed){
      var ae=document.activeElement,typing=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)&&$("vpkl").contains(ae);
      if(!$("vpkl").classList.contains("hide")&&!typing)pkRender();
    }
  });
}
function pkPush(){
  var d=pkDirty(),now=Date.now(),rows=[],delSent={};
  d.forEach(function(x){
    x.r.u=Math.max(now,(x.r.u||0)+1);
    var row={key:x.key,u:x.r.u,json:x.j};
    if(x.t==="abs"){var p=pkItem(x.r.pkl);if(p){row.nama=p.nama;row.sekolah=p.sekolah;row.bagian=p.bagian||""}}
    rows.push(row);
  });
  Object.keys(PKL.del).forEach(function(k){delSent[k]=PKL.del[k];rows.push({key:k,u:PKL.del[k],del:1,json:""})});
  if(!rows.length)return Promise.resolve();
  pkSv(true);
  return fetch(OPL_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({token:OPL_TOKEN,pkl:1,rows:rows})}).then(function(r){return r.json()}).then(function(res){
    if(!res||!res.ok)throw new Error(res&&res.error||"?");
    d.forEach(function(x){PKL.syn[x.key]=x.j});
    Object.keys(delSent).forEach(function(k){if(PKL.del[k]===delSent[k])delete PKL.del[k]});
    pkSv(true);
  });
}
function pkAlpaGate(){if(typeof perm==="function"&&perm("pkl"))pkAutoAlpa()}
function pkSync(){
  if(!SHEET_ON||pkBusy||!navigator.onLine){pkInd();return}
  pkBusy=true;pkErr=false;pkInd();
  pkPull().then(pkBackfill).then(pkAlpaGate).then(pkPush).then(function(){pkLast=Date.now()}).catch(function(e){pkErr=true;try{console.error(e)}catch(x){}}).then(function(){
    pkBusy=false;pkInd();
    if(!pkErr&&(pkDirty().length||Object.keys(PKL.del).length))pkSyncSoon();
  });
}
function pkSyncSoon(){clearTimeout(pkT);pkT=setTimeout(pkSync,700)}
setInterval(function(){if(!document.hidden&&($("vpkl")&&!$("vpkl").classList.contains("hide")||pkErr||pkDirty().length||Object.keys(PKL.del).length))pkSync()},30000);
document.addEventListener("visibilitychange",function(){if(!document.hidden&&!$("vpkl").classList.contains("hide"))pkSync()});
window.addEventListener("online",pkSync);window.addEventListener("offline",pkInd);
setTimeout(pkSync,2500);
