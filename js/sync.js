/* Sinkron Google Sheet untuk data estimasi, Man Power, pengaturan, akun */
(function(){
  var URL_GS = "https://script.google.com/macros/s/AKfycbyK_UAfxtYtMhtSDgnG0-2qrsjOcrQZ0emfLaQEkA4_PgrXrnbfSCeX0tIbFmF0w3bFdw/exec";
  var TOKEN  = "astrido1234"; // harus sama dengan di Code.gs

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
  function accDirty(){ return ACC.upd > 0 && snap[3] !== JSON.stringify(accSyncRow()); }

  function dirty(){
    var d = DB.rows.filter(function(r){ return snap[r.id] !== JSON.stringify(r); });
    if (mpDirty()) d.push(mpSyncRow());
    if (cfgDirty()) d.push(cfgSyncRow());
    if (accDirty()) d.push(accSyncRow());
    return d;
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
    var rows = dirty();
    var dels = delBlocked ? [] : DEL.slice();
    if (!rows.length && !dels.length) return;
    var sent = rows.map(function(r){ return [r.id, JSON.stringify(r)]; });
    busy = true; gen++; updInd();
    fetch(URL_GS, {
      method: "POST",
      headers: {"Content-Type": "text/plain;charset=utf-8"},
      body: JSON.stringify(dels.length ? {token: TOKEN, rows: rows, del: dels} : {token: TOKEN, rows: rows})
    }).then(function(r){ return r.json(); }).then(function(d){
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
      if (dirty().length || (DEL.length && !delBlocked)) push();
    }).catch(function(err){
      busy = false; lastErr = true; updInd();
      console.error("push gagal:", err);
      toast("Gagal kirim: " + (err && err.message ? err.message : err));
    });
  }

  function rerender(){
    if (!panelOpen) return;
    if (!$("vf").classList.contains("hide")) fuRender();
    else if (!$("vdb").classList.contains("hide")) dbRender();
    else if (!$("vlp").classList.contains("hide")) lpRender();
    else if (!$("vs").classList.contains("hide")) { muat(); try{markSel()}catch(e){} }
  }

  // Man Power dari Sheet: dipakai jika lebih baru dan tidak ada perubahan lokal yang belum terkirim
  function applyMp(rm){
    if (!rm || !Array.isArray(rm.list)) return;
    var ru = +rm.upd || 0;
    if (ru > MPUPD && !mpDirty()) {
      MP = mpClean(rm.list); MPUPD = ru; mpStore();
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

  // Akun login dari Sheet
  function applyAcc(rm){
    if (!rm || !rm.users || typeof rm.users !== "object") return;
    var ru = +rm.upd || 0;
    if (ru > ACC.upd && !accDirty()) {
      ACC.users = accClean(rm.users); ACC.upd = ru; accStore();
      snap[3] = JSON.stringify(accSyncRow());
      accAfterRemote();
    } else if (ru === ACC.upd && ru > 0 && snap[3] === undefined) {
      snap[3] = JSON.stringify(accSyncRow());
    }
  }

  // Ambil data terbaru dari Google Sheet lalu gabungkan
  function pull(showToast){
    if (!SHEET_ON) { if (showToast) toast("Mode beta: tidak terhubung ke Google Sheet"); return; }
    if (pulling || busy) return;
    var g0 = gen;
    pulling = true; updInd();
    fetch(URL_GS + "?token=" + encodeURIComponent(TOKEN)).then(function(r){ return r.json(); }).then(function(d){
      pulling = false;
      if (!d.ok) throw new Error("ditolak");
      if (g0 !== gen || busy) { updInd(); return; }   // ada simpan/kirim saat menunggu: data dari Sheet sudah basi, abaikan
      // pisahkan baris Man Power dari data estimasi
      var mpRemote = null, cfgRemote = null, accRemote = null;
      d.rows = d.rows.filter(function(r){
        if (r && r.mp === true) { mpRemote = r; return false; }
        if (r && r.cfg === true) { cfgRemote = r; return false; }
        if (r && r.acc === true) { accRemote = r; return false; }
        return true;
      });
      applyMp(mpRemote);
      applyCfg(cfgRemote);
      applyAcc(accRemote);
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
    }).catch(function(){
      pulling = false; lastErr = true; updInd();
      if (showToast) toast("Tidak bisa terhubung ke Google Sheet");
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
      fetch(URL_GS + "?token=" + encodeURIComponent(TOKEN)).then(function(r){ return r.json(); }).then(function(d){
        var ms = Date.now() - t0;
        if (!d || !d.ok) { cb(false, "Server terjangkau (" + ms + " md) tetapi permintaan ditolak" + (d && d.error ? ": " + d.error : ". Cek TOKEN di web dan di Code.gs.")); return; }
        var n = (d.rows || []).filter(function(r){ return !(r && (r.mp || r.cfg || r.acc)); }).length;
        cb(true, "Terhubung ke Google Sheet (" + ms + " md). Isi Sheet: " + n + " data estimasi.");
      }).catch(function(e){
        cb(false, "Tidak bisa terhubung" + (e && e.message ? " (" + e.message + ")" : "") + ". Cek internet atau URL Apps Script.");
      });
    }
  };

  window.addEventListener("online", function(){ pull(); });
  setInterval(function(){ if (!document.hidden) pull(); }, 30000);
  updInd();
  pull();
})();
