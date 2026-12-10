/* Sinkron Google Sheet untuk data estimasi, Man Power, pengaturan, akun */
(function(){
  /* Semua permintaan lewat gsCall() di core.js: POST + sesi login. Tanpa login hanya boleh membuat estimasi baru. */
  var verData = "", verPub = "";   // versi data terakhir dari server; bila belum berubah, server tidak mengirim ulang isi Sheet

  var snap = {};
  try { snap = JSON.parse(localStorage.getItem("estsnap") || "{}"); } catch(e){}
  function saveSnap(){ try { localStorage.setItem("estsnap", JSON.stringify(snap)); } catch(e){} }

  // antrean hapus: id yang sudah dihapus di web tapi belum dihapus di Google Sheet
  var DEL = [];
  try { DEL = (JSON.parse(localStorage.getItem("estdel") || "[]") || []).map(Number); } catch(e){}
  function saveDel(){ try { localStorage.setItem("estdel", JSON.stringify(DEL)); } catch(e){} }
  var delBlocked = false;   // true jika Code.gs belum mendukung hapus

  var _sv = sv, busy = false, pulling = false, gen = 0;  // gen: berubah tiap ada simpan/kirim, untuk membuang hasil pull yang basi

  var lastOk = 0, lastErr = false;

  function mpDirty(){ return MPUPD > 0 && snap[1] !== JSON.stringify(mpSyncRow()); }

  function cfgDirty(){ return CFGUPD > 0 && snap[2] !== JSON.stringify(cfgSyncRow()); }

  function dirty(){
    var d = DB.rows.filter(function(r){ return snap[r.id] !== JSON.stringify(r); });
    if (mpDirty()) d.push(mpSyncRow());
    if (cfgDirty()) d.push(cfgSyncRow());
    return d;
  }
  // Tanpa login: hanya estimasi yang belum pernah terkirim (baru dibuat) yang boleh dikirim
  function pushable(){
    var d = dirty();
    return SES.s ? d : d.filter(function(r){ return !r.mp && !r.cfg && snap[r.id] === undefined; });
  }

  // ---- indikator status sinkron ----
  var ind = document.getElementById("syncInd");
  function updInd(){
    if (!ind) return;
    if (!SHEET_ON) {
      ind.className = "sync-ind wait"; ind.lastChild.textContent = "Beta · lokal saja"; ind.title = "Mode beta: tidak terhubung ke Google Sheet";
      try { sysRender(); } catch(e){}
      return;
    }
    var n = dirty().length + DEL.length, st, tx;
    if (busy || pulling) { st = "busy"; tx = "Menyinkronkan…"; }
    else if (!navigator.onLine) { st = "err"; tx = "Offline" + (n ? " · " + n + " belum terkirim" : ""); }
    else if (lastErr) { st = "err"; tx = "Gagal sinkron" + (n ? " · " + n + " belum terkirim" : ""); }
    else if (n) { st = "wait"; tx = n + " menunggu kirim"; }
    else if (lastOk) {
      var t = new Date(lastOk);
      st = "ok"; tx = "Tersinkron " + ("0" + t.getHours()).slice(-2) + ":" + ("0" + t.getMinutes()).slice(-2);
    } else { st = "busy"; tx = "Menghubungkan…"; }
    ind.className = "sync-ind " + st;
    ind.lastChild.textContent = tx; ind.title = tx;
    try { sysRender(); } catch(e){}
  }
  if (ind) ind.onclick = function(){ pull(true); };
  window.addEventListener("offline", updInd);

  // Kirim data yang baru/berubah ke Google Sheet
  function push(){
    if (!SHEET_ON || busy) return;
    var rows = pushable();
    var dels = (delBlocked || !SES.s) ? [] : DEL.slice();
    if (!rows.length && !dels.length) return;
    var sent = rows.map(function(r){ return [r.id, JSON.stringify(r)]; });
    busy = true; gen++; updInd();
    gsCall(dels.length ? {op: "data.put", rows: rows, del: dels} : {op: "data.put", rows: rows}).then(function(d){
      busy = false; gen++;
      if (!d.ok) throw new Error("ditolak: " + (d.error || "?"));
      sent.forEach(function(s){ snap[s[0]] = s[1]; });
      saveSnap();
      if (dels.length) {
        var okd = Array.isArray(d.deleted) ? d.deleted.map(Number) : [];
        DEL = DEL.filter(function(x){ return okd.indexOf(x) < 0; });
        saveDel();
        if (dels.some(function(x){ return okd.indexOf(x) < 0; })) {
          delBlocked = true;
          throw new Error("hapus di Google Sheet belum didukung, perbarui Code.gs");
        }
      }
      lastOk = Date.now(); lastErr = false; updInd();
      toast("Tersimpan ke Google Sheet");
      if (pushable().length || (DEL.length && !delBlocked && SES.s)) push();
    }).catch(function(err){
      busy = false; lastErr = true; updInd();
      toast("Gagal kirim: " + errMsg(err));
    });
  }

  function rerender(){
    if (!panelOpen) { if (window.renderHomeDash) renderHomeDash(); return; }   // di beranda HP: segarkan kartu ringkasan
    if (!$("vf").classList.contains("hide")) fuRender();
    else if (!$("vdb").classList.contains("hide")) dbRender();
    else if (!$("vlp").classList.contains("hide")) lpRender();
    else if (!$("vs").classList.contains("hide")) { muat(); try{markSel()}catch(e){} }
  }

  // Man Power dari Sheet: dipakai jika lebih baru dan tidak ada perubahan lokal yang belum terkirim
  // Tanpa login server hanya mengirim nama & jabatan (tanpa nomor HP). Penanda "mppub" mencatat bahwa daftar lokal belum lengkap.
  function mpPubLocal(){ try { return localStorage.getItem("mppub") === "1"; } catch(e){ return false; } }
  function applyMp(rm, pub){
    if (!rm || !Array.isArray(rm.list)) return;
    var ru = +rm.upd || 0;
    if ((ru > MPUPD || (!pub && ru >= MPUPD && mpPubLocal())) && !mpDirty()) {
      MP = mpClean(rm.list); MPUPD = ru; mpStore();
      try { localStorage.setItem("mppub", pub ? "1" : "0"); } catch(e){}
      snap[1] = JSON.stringify(mpSyncRow());
      mpApply();
      var open = !$("vst").classList.contains("hide") && !$("stBody").classList.contains("hide");
      if (!open) { try { stRender(); } catch(e){} }
    } else if (ru === MPUPD && ru > 0 && snap[1] === undefined) {
      snap[1] = JSON.stringify(mpSyncRow());
    }
  }

  // Pengaturan (pesan WA, aturan follow up, tipe kendaraan) dari Sheet
  function applyCfg(rm){
    if (!rm) return;
    var ru = +rm.upd || 0;
    if (ru > CFGUPD && !cfgDirty()) {
      cfgAssign(cfgClean(rm), ru); cfgStore();
      snap[2] = JSON.stringify(cfgSyncRow());
      cfgAfterRemote();
    } else if (ru === CFGUPD && ru > 0 && snap[2] === undefined) {
      snap[2] = JSON.stringify(cfgSyncRow());
    }
  }

  // Ambil data terbaru dari Google Sheet lalu gabungkan
  function pull(showToast){
    if (!SHEET_ON) { if (showToast) toast("Mode beta: tidak terhubung ke Google Sheet"); return; }
    if (pulling || busy) return;
    var g0 = gen;
    pulling = true; updInd();
    var pub = !SES.s;
    gsCall(pub ? {op: "pub.get", v: verPub} : {op: "data.get", v: verData}).then(function(d){
      pulling = false;
      if (!d.ok) throw new Error(d.error || "ditolak");
      if (g0 !== gen || busy) { updInd(); return; }   // ada simpan/kirim saat menunggu: data dari Sheet sudah basi, abaikan
      if (d.same) {                                   // tidak ada perubahan di server sejak pull terakhir
        lastOk = Date.now(); lastErr = false; updInd();
        if (showToast) toast("Data sudah yang terbaru");
        push(); return;
      }
      // pisahkan baris Man Power & Pengaturan dari data estimasi
      var mpRemote = null, cfgRemote = null;
      d.rows = (d.rows || []).filter(function(r){
        if (r && r.mp === true) { mpRemote = r; return false; }
        if (r && r.cfg === true) { cfgRemote = r; return false; }
        return !(r && r.acc === true);
      });
      applyMp(mpRemote, pub);
      applyCfg(cfgRemote);
      if (pub) {   // tanpa login: data estimasi tidak diunduh
        verPub = d.ver || ""; lastOk = Date.now(); lastErr = false; updInd();
        if (showToast) toast("Pengaturan dimuat. Login untuk melihat data estimasi");
        push(); return;
      }
      verData = d.ver || "";
      var remote = {};
      d.rows.forEach(function(r){ if (DEL.indexOf(Number(r.id)) > -1) return; remote[r.id] = r; });   // yang antre dihapus jangan dimunculkan lagi
      var merged = [];
      DB.rows.forEach(function(l){
        var isDirty = snap[l.id] !== JSON.stringify(l);
        if (isDirty) { merged.push(l); return; }       // perubahan lokal belum terkirim: pertahankan
        if (remote[l.id]) { merged.push(JSON.stringify(remote[l.id]) === JSON.stringify(l) ? l : remote[l.id]); delete remote[l.id]; }
        // sudah dihapus di Sheet: dibuang dari lokal
      });
      Object.keys(remote).forEach(function(id){ merged.push(remote[id]); });
      merged.sort(function(a,b){ return a.id - b.id; });
      DB.rows = merged;
      // perbarui snapshot untuk data yang berasal dari Sheet
      d.rows.forEach(function(r){
        var cur = DB.rows.filter(function(x){ return x.id === r.id; })[0];
        if (cur && JSON.stringify(cur) === JSON.stringify(r)) snap[r.id] = JSON.stringify(r);
      });
      saveSnap();
      lastOk = Date.now(); lastErr = false;
      _sv();            // simpan cache lokal
      rerender();
      if (showToast) toast("Dimuat ulang dari Google Sheet");
      push();           // kirim data lokal yang belum terkirim
    }).catch(function(e){
      pulling = false; lastErr = true; updInd();
      if (showToast) toast("Tidak bisa terhubung ke Google Sheet (" + errMsg(e) + ")");
    });
  }

  // Setiap sv() (simpan) otomatis ikut kirim ke Sheet
  sv = function(){ gen++; _sv(); push(); updInd(); };

  // Tarik data terbaru saat buka menu peran
  // Hapus permanen: buang dari lokal, antre hapus di Sheet
  var _hr = hapusRow;
  hapusRow = function(id){
    if (!canDel()) { toast("Login dulu untuk menghapus data"); return; }
    if (DEL.indexOf(id) < 0) DEL.push(id);
    saveDel();
    delete snap[id]; saveSnap();
    delBlocked = false;
    _hr(id);
  };

  window.syncNow = function(){ verData = ""; pull(); };   // dipanggil setelah login

  var _or = openRole;
  openRole = function(r){ _or(r); pull(); };

  // Tombol "Muat ulang" ambil dari Google Sheet
  $("rf").onclick = function(){ pull(true); };
  $("fr").onclick = function(){ pull(true); };

  // dipakai menu Pengaturan > Status Sistem
  window.SYS = {
    state: function(){ return {lastOk: lastOk, lastErr: lastErr, busy: busy || pulling, pending: dirty().length, del: DEL.length, delBlocked: delBlocked}; },
    pull: function(t){ pull(t); },
    push: function(){ delBlocked = false; push(); },
    test: function(cb){
      if (!SHEET_ON) { cb(false, "Mode beta: Google Sheet dimatikan, tidak ada koneksi yang diuji."); return; }
      var t0 = Date.now();
      gsCall({op: "ping"}).then(function(d){
        var ms = Date.now() - t0;
        if (!d || !d.ok) { cb(false, "Server terjangkau (" + ms + " md) tetapi menolak" + (d && d.error ? ": " + d.error : "") + (d && d.error === "versi" ? ". Code.gs belum versi 3.0.0." : "")); return; }
        cb(true, "Terhubung ke Google Sheet (" + ms + " md). Server v" + (d.ver || "?") + ". Login: " + (SES.s ? SES.u + " (" + SES.r + ")" : "belum"));
      }).catch(function(e){
        cb(false, "Tidak bisa terhubung" + (e ? " (" + errMsg(e) + ")" : "") + ". Cek internet atau URL Apps Script.");
      });
    }
  };

  window.addEventListener("online", function(){ pull(); });
  setInterval(function(){ if (!document.hidden) pull(); }, 30000);
  updInd();
  pull();
})();
