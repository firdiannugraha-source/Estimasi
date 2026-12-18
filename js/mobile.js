/* Tampilan HP: header aplikasi, beranda ringkasan, bar menu bawah. Di PC skrip ini tidak mengubah tampilan apa pun. */
(function(){
  var MQ = window.matchMedia ? window.matchMedia("(max-width:767px)") : {matches:false};
  var TITLES = {h:"Beranda", m:"Buat Estimasi (Mekanik)", sp:"Sparepart", sa:"Service Advisor", fu:"Follow Up", db:"Database",
                lp:"Laporan", opl:"Laporan Penjualan OPL", pkl:"PKL", st:"Pengaturan"};

  /* tampilkan elemen khusus HP (atribut hidden dilepas; di PC CSS tetap menyembunyikannya) */
  Array.prototype.forEach.call(document.querySelectorAll(".m-ui"), function(el){ el.removeAttribute("hidden"); });

  /* tema gelap/terang: hanya di HP. Pilihan disimpan; bila belum memilih, HP memakai tema gelap */
  function applyTheme(t){
    document.documentElement.setAttribute("data-theme", t);
    $("themeIcon").innerHTML = t==="light"
      ? '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  }
  function curTheme(){ return document.documentElement.getAttribute("data-theme")==="light" ? "light" : "dark"; }
  if (MQ.matches) {
    var saved = "dark";
    try { saved = localStorage.getItem("est_theme") === "light" ? "light" : "dark"; } catch(e){}
    applyTheme(saved);
  }
  $("themeBtnTop").onclick = function(){
    var nxt = curTheme()==="light" ? "dark" : "light";
    try { localStorage.setItem("est_theme", nxt); } catch(e){}
    applyTheme(nxt);
  };

  $("brandHomeTop").onclick = function(e){ e.preventDefault(); goHome(); };
  $("srcBtnTop").onclick = function(){
    if (!(ADM||USR)) { lgOpen(); return; }
    $("srcBtn").click();
  };

  $("bn-h").onclick  = function(){ goHome(); };
  $("bn-sp").onclick = function(){ openRole("sp"); };
  $("bn-add").onclick= function(){ openRole("m"); };
  $("bn-sa").onclick = function(){ openRole("sa"); };
  $("bn-db").onclick = function(){ openRole("db"); };

  $("qLogin").onclick = function(){
    if (ADM||USR) { if (confirm("Keluar dari akun " + (ADM||USR) + "?")) lgOut(); }
    else lgOpen();
  };
  $("kpiCardTotal").onclick = function(){ openRole("db"); };
  $("kpiCardWait").onclick  = function(){ openRole("sp"); };
  $("kpiCardSa").onclick    = function(){ openRole("sa"); };

  function itemTotal(it){ return (Number(it.harga)||0) * (Number(it.qty)||1); }

  /* Menu Lainnya: ikon-ikon menu yang sama dengan sidebar (sidebar tidak dipakai di HP). Hanya menu yang boleh diakses akun aktif. */
  var HOME_MENU = [["tm","m"],["ts","sp"],["ta","sa"],["tf","fu"],["tdb","db"],["tlp","lp"],["topl","opl"],["tpkl","pkl"],["tst","st"]];
  var MENU_FIRST = ["tf","topl","tpkl"];   // menu yang tampil di beranda: Follow Up, Laporan Penjualan OPL, PKL; "Selengkapnya" membuka semuanya
  var menuAll = false;
  $("menuMore").onclick = function(){ menuAll = !menuAll; renderHomeMenu(); };
  function renderHomeMenu(){
    var avail = HOME_MENU.filter(function(m){ var b = $(m[0]); return b && !b.classList.contains("hide"); });
    var first = MENU_FIRST.map(function(id){ return avail.filter(function(m){ return m[0] === id; })[0]; }).filter(Boolean);
    if (!first.length) first = avail.slice(0, 3);        // akun yang tidak punya ketiga menu itu (mis. belum login)
    var list = menuAll ? first.concat(avail.filter(function(m){ return first.indexOf(m) < 0; })) : first;
    $("homeMenu").innerHTML = list.map(function(m){
      var b = $(m[0]), use = b.querySelector("use"), href = use ? use.getAttribute("href") : "";
      return '<button type="button" class="menu-tile" data-r="'+m[1]+'"><span class="menu-ic"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="'+href+'"/></svg></span><span class="menu-lb">'+esc(b.textContent.trim())+'</span></button>';
    }).join("");
    $("secMore").hidden = !list.length || !(ADM || USR);   // belum login: Menu Lainnya tidak ditampilkan
    $("menuMore").hidden = avail.length <= first.length;
    $("menuMore").textContent = menuAll ? "Ringkas \u2039" : "Selengkapnya \u203a";
    Array.prototype.forEach.call($("homeMenu").querySelectorAll(".menu-tile"), function(t){ t.onclick = function(){ openRole(t.getAttribute("data-r")); }; });
  }

  /* ---- Belum login: progres estimasi yang dikirim dari HP ini (hanya tahap 0/1/2 dari server, tanpa data estimasi) ---- */
  var MYK = "myEst", MYS = "myEstSt", PST = {}, PP = {}, pChk = 0, pBusy = false, PERR = "", shownN = 0;
  try { var c0 = JSON.parse(localStorage.getItem(MYS) || "{}"); PST = c0.st || {}; PP = c0.p || {}; } catch(e){}
  function saveSt(){ try { localStorage.setItem(MYS, JSON.stringify({st: PST, p: PP})); } catch(e){} }
  function mine(){                                       // hanya estimasi hari ini: yang kemarin hilang otomatis tiap pukul 00.00
    var a; try { a = JSON.parse(localStorage.getItem(MYK) || "[]"); } catch(e){ a = []; }
    var today = tYMD(new Date()), keep = a.filter(function(x){ return tYMD(new Date(Number(x.id))) === today; });
    if (keep.length !== a.length) { mineSave(keep); a.forEach(function(x){ if (keep.indexOf(x) < 0) { delete PST[x.id]; delete PP[x.id]; } }); saveSt(); }
    return keep;
  }
  function mineSave(a){ try { localStorage.setItem(MYK, JSON.stringify(a.slice(0, 5))); } catch(e){} }
  var _svM = sv, lastSent = 0;
  sv = function(){                                      // catat estimasi baru yang dibuat saat belum login
    _svM.apply(this, arguments);
    var lr = (DB.rows || []).slice(-1)[0];               // setelah menekan Kirim di form Mekanik -> kembali ke Beranda
    if (lr && Math.abs(Date.now() - Number(lr.id)) < 3000 && Number(lr.id) !== lastSent && !$("vm").classList.contains("hide")) {
      lastSent = Number(lr.id);
      setTimeout(function(){ goHome(); }, 700);
    }
    if (ADM || USR) return;
    var m = mine(), rows = DB.rows || [], ch = false;
    rows.slice(-3).forEach(function(r){
      if (Math.abs(Date.now() - Number(r.id)) < 15000 && !m.some(function(x){ return x.id === r.id; })) { m.unshift({id: r.id, np: r.nopol, tp: r.tipe}); ch = true; }
    });
    if (ch) { mineSave(m); pChk = 0; renderProg(); }
  };
  var PSTEP = ["Terkirim", "Harga diisi", "Konfirmasi SA"];
  var PMSG = [["Menunggu harga sparepart", "wait"], ["Harga sudah diisi, menunggu konfirmasi SA", ""], ["Sudah dikonfirmasi SA", "ok"]];
  function renderProg(){
    pushUI();
    var m = mine(), box = $("myProg");
    shownN = m.length;
    if (ADM || USR) { box.hidden = true; return; }
    box.hidden = !m.length; $("dashAnon").hidden = !!m.length;
    $("kpiTitle").textContent = m.length ? "Progres Estimasi Saya" : "Ringkasan Estimasi";
    box.innerHTML = m.map(function(x){
      var st = PST[x.id] === undefined ? -2 : PST[x.id];
      var d = [0,1,2].map(function(i){ return '<span class="prog-dot'+(st >= i ? ' on' : '')+'"></span>'+(i < 2 ? '<span class="prog-line'+(st > i ? ' on' : '')+'"></span>' : ''); }).join("");
      var pt = "";
      if (st === 2 && PP[x.id]) pt = '<div class="prog-parts"><div class="prog-pt">Part yang diganti</div>' + (PP[x.id].length ? PP[x.id].map(function(n){ return '<span class="prog-chip">'+esc(n)+'</span>'; }).join("") : '<span class="prog-none">Tidak ada part yang diganti</span>') + '</div>';
      var msg = st >= 0 ? PMSG[st] : st === -1 ? ["Belum diterima server (estimasi belum sampai)", "wait"] : PERR ? ["Status belum bisa dicek (" + esc(PERR) + ")", "wait"] : ["Memeriksa status…", ""];
      return '<div class="prog-card"><div class="prog-top">'+esc(x.np||"-")+(x.tp ? ' · '+esc(x.tp) : '')+'</div><div class="prog-steps">'+d+'</div><div class="prog-lbls">'+PSTEP.map(function(t){ return '<span>'+t+'</span>'; }).join("")+'</div><div class="prog-msg '+msg[1]+'">'+msg[0]+'</div>'+pt+'</div>';
    }).join("");
  }
  function checkProg(gap){
    var m = mine();
    if (!m.length || (ADM || USR) || pBusy || !navigator.onLine || Date.now() - pChk < (gap || 0)) return;
    pChk = Date.now(); pBusy = true;
    gsCall({op: "est.status", ids: m.map(function(x){ return x.id; })}, 15000).then(function(d){
      pBusy = false;
      if (!d || !d.ok) { PERR = (d && d.error === "sesi") ? "server belum diperbarui" : String((d && d.error) || "tanpa jawaban"); renderProg(); return; }
      PERR = "";
      var gone = [], fin = [];
      (d.rows || []).forEach(function(r){
        // pernah ada di server lalu hilang = dihapus admin; tidak pernah muncul lebih dari 30 menit = dianggap tidak ada lagi
        if (r.st === -1 && (PST[r.id] >= 0 || Date.now() - Number(r.id) > 1800000)) gone.push(String(r.id));
        else {
          if (r.st === 2 && PST[r.id] !== undefined && PST[r.id] < 2) fin.push(r.id);   // baru saja dikonfirmasi SA
          PST[r.id] = r.st; if (r.p) PP[r.id] = r.p;
        }
      });
      if (fin.length) alertDone(fin);
      if (gone.length) { mineSave(mine().filter(function(x){ return gone.indexOf(String(x.id)) < 0; })); gone.forEach(function(id){ delete PST[id]; delete PP[id]; }); }
      saveSt();
      renderProg();
    }).catch(function(e){ pBusy = false; PERR = (e && e.name === "AbortError") ? "waktu habis" : "tidak ada koneksi"; renderProg(); });
  }
  /* otomatis memperbarui tanpa refresh: cek tiap 6 dtk selagi estimasi belum sampai server, tiap 20 dtk selagi belum dikonfirmasi SA, lalu berhenti */
  setInterval(function(){
    if (!(ADM || USR) && mine().length !== shownN) renderProg();    // pergantian hari (00.00) langsung menghapus kartu
    if (document.hidden || ADM || USR) return;
    var m = mine(); if (!m.length) return;
    var unsent = m.some(function(x){ return PST[x.id] === undefined || PST[x.id] === -1; });
    var open = m.some(function(x){ return PST[x.id] === undefined || PST[x.id] < 2; });
    if (!open) return;
    checkProg(unsent ? 6000 : 20000);
  }, 3000);
  document.addEventListener("visibilitychange", function(){ if (!document.hidden) { renderProg(); checkProg(3000); } });

  /* tombol menu yang butuh login: dinonaktifkan (tidak bisa dipencet) selama akun tidak punya akses */
  function lockMenus(){
    ["sp","sa","db"].forEach(function(r){ $("bn-"+r).disabled = !perm(r); });
    $("srcBtnTop").disabled = !(ADM||USR);
  }

  window.renderHomeDash = function(){
    lockMenus();
    var logged = !!(ADM||USR);
    $("qLoginTxt").textContent = logged ? (SES.u || "Aktif") + " · Keluar" : "Login Akun";
    $("kpiGrid").hidden = !logged;
    $("kpiTitle").textContent = (!logged && mine().length) ? "Progres Estimasi Saya" : "Ringkasan Estimasi";
    renderHomeMenu();
    if (!logged) { renderProg(); checkProg(8000); return; }
    $("dashAnon").hidden = true; $("myProg").hidden = true;

    var rows = (typeof DB!=="undefined" && DB.rows) ? DB.rows : [];
    var now = new Date(), ym = now.getFullYear() + "-" + ("0"+(now.getMonth()+1)).slice(-2), today = tYMD(now);
    var todayCount = 0, waitCount = 0, saReady = 0, monthVal = 0;
    rows.forEach(function(r){
      var tgl = String(r.tgl||""), thisMonth = tgl.indexOf(ym) === 0, items = r.items || [], unpriced = false;
      if (tgl.indexOf(today) === 0) todayCount++;
      items.forEach(function(it){ if (!(Number(it.harga)||0)) unpriced = true; if (thisMonth) monthVal += itemTotal(it); });
      if (unpriced || !items.length) waitCount++; else saReady++;
    });
    $("kpiTotal").textContent = todayCount;
    $("kpiWait").textContent = waitCount;
    $("kpiSa").textContent = saReady;
    $("kpiVal").textContent = "Rp " + rp(monthVal);
  };

  /* dipanggil setiap pindah menu (dari ui.js). Aman dipanggil di PC: hanya mengganti kelas yang tidak berefek di sana. */
  window.syncMobileUI = function(r){
    var home = (r === "h");
    Array.prototype.forEach.call(document.querySelectorAll(".mhome"), function(el){ el.classList.toggle("mh-off", !home); });
    $("appPageTitle").textContent = TITLES[r] || "Estimasi Part";
    [["bn-h","h"],["bn-sp","sp"],["bn-add","m"],["bn-sa","sa"],["bn-db","db"]].forEach(function(p){ $(p[0]).classList.toggle("on", p[1]===r); });
    if (home) renderHomeDash();
  };
  /* ---- Halaman detail SA: unduh PDF / JPG. Sebelum konfirmasi = semua part sesuai estimasi; sesudah konfirmasi = part yang belum diganti ---- */
  var DLR = null;
  function saDlUI() {
    if (!DLR) {
      DLR = document.createElement("div"); DLR.id = "saDl"; DLR.style.display = "none";
      [["Unduh PDF", "pdf"], ["Unduh JPG", "jpg"]].forEach(function (x) {
        var b = document.createElement("button"); b.type = "button"; b.className = "b o"; b.dataset.k = x[1];
        b.style.cssText = "margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px";
        b.onclick = function () {
          var r = cur && (DB.rows.filter(function (y) { return y.id === cur.id; })[0] || cur);
          if (r) (x[1] === "pdf" ? unduhPdf : unduhJpg)(r);
        };
        DLR.appendChild(b);
      });
      var ref = $("cetak"); ref.parentNode.insertBefore(DLR, ref.nextSibling);
    }
    var r = cur && (DB.rows.filter(function (y) { return y.id === cur.id; })[0] || cur), on = role === "sa" && !!r;
    DLR.style.display = on ? "" : "none";
    if (on) Array.prototype.forEach.call(DLR.children, function (b) {
      b.innerHTML = ic("dl") + (b.dataset.k === "pdf" ? "Unduh PDF" : "Unduh JPG") + (r.konfirm ? " (part belum diganti)" : "");
    });
  }
  var _buka = buka;
  buka = function (r) { _buka(r); saDlUI(); };

  /* ---- Popup setelah simpan (HP): Sparepart -> cetak PDF; SA -> hubungi mekanik, cetak, unduh. Setelah itu kembali ke daftar tab pertama ---- */
  var dm = document.createElement("div");
  dm.id = "doneModal"; dm.className = "lg-modal hide"; dm.setAttribute("role", "dialog"); dm.setAttribute("aria-modal", "true");
  document.body.appendChild(dm);

  function doneBack() {
    dm.classList.add("hide"); dm.innerHTML = "";
    $("f0").click();        // tab "Belum diisi" (Sparepart) / "Siap dikonfirmasi" (SA)
    $("back").click();      // tutup jendela pengisian, tampilkan daftar
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function doneBtn(label, icon, cls, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.className = cls; b.style.marginTop = "8px";
    b.innerHTML = (icon ? ic(icon) : "") + label;
    if (icon) b.style.cssText += ";display:flex;align-items:center;justify-content:center;gap:8px";
    b.onclick = fn; return b;
  }
  function doneModal(kind, r) {
    var sa = kind === "sa", box = document.createElement("div");
    box.className = "lg-box"; box.style.cssText += ";position:relative;max-height:88vh;overflow-y:auto";
    var x = document.createElement("button");   // tutup (X) di pojok kanan atas
    x.type = "button"; x.className = "pdf-btn"; x.setAttribute("aria-label", "Tutup"); x.innerHTML = ic("x");
    x.style.cssText = "position:absolute;top:10px;right:10px;width:34px;height:34px";
    x.onclick = doneBack; box.appendChild(x);
    var t = document.createElement("div"); t.className = "section-title";
    t.style.paddingRight = "40px"; t.textContent = sa ? "Konfirmasi tersimpan" : "Harga tersimpan"; box.appendChild(t);
    var sub = document.createElement("div"); sub.className = "sub"; sub.style.marginTop = "0";
    sub.textContent = ((r.tipe || "") + " " + (r.nopol || "")).trim() + (sa ? ". Pilih tindakan berikutnya." : ". Cetak PDF estimasi sekarang?");
    box.appendChild(sub);
    if (sa) {
      var lb = document.createElement("div"); lb.className = "sub"; lb.textContent = "Kirim hasil konfirmasi via WhatsApp";
      box.appendChild(lb);
      var names = String(r.mek || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      if (!names.length) { var e = document.createElement("div"); e.className = "sub"; e.textContent = "Mekanik tidak tercatat."; box.appendChild(e); }
      names.forEach(function (n) {
        var num = waNum(hpOf(n)), el;
        if (num) {
          el = document.createElement("a"); el.href = "https://wa.me/" + num + "?text=" + encodeURIComponent(hmMsg(n, r));
          el.target = "_blank"; el.rel = "noopener";
        } else {
          el = document.createElement("button"); el.type = "button";
          el.onclick = function () { toast("Nomor " + cap1(n) + " belum diisi di Pengaturan > Man Power"); };
        }
        el.className = "b"; el.style.cssText = "margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;box-sizing:border-box";
        el.innerHTML = ic("chat") + "Hubungi " + esc(cap1(n));
        box.appendChild(el);
      });
      var pend = fuItems(r), l2 = document.createElement("div");   // pesan customer & dokumen: hanya part yang belum diganti
      l2.className = "sub"; l2.style.marginTop = "14px";
      l2.textContent = pend.length ? "Part yang belum diganti (" + pend.length + "): pesan customer dan dokumen hanya memuat part ini" : "Semua part sudah diganti, tidak ada part yang belum diganti.";
      box.appendChild(l2);
      if (pend.length) {
        var cl = waLink(r.hp, r), ce;   // pesan memakai template Pengaturan > Pesan WhatsApp Follow Up
        if (cl) { ce = document.createElement("a"); ce.href = cl; ce.target = "_blank"; ce.rel = "noopener"; }
        else { ce = document.createElement("button"); ce.type = "button"; ce.onclick = function () { toast("No. HP customer belum diisi"); }; }
        ce.className = "b"; ce.style.cssText = "margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;box-sizing:border-box" + (cl ? "" : ";opacity:.55");
        ce.innerHTML = ic("chat") + "Kirim pesan ke customer";
        box.appendChild(ce);
        box.appendChild(doneBtn("Cetak PDF", "print", "b o", function () { cetakPdf(r); }));
        box.appendChild(doneBtn("Unduh PDF", "dl", "b o", function () { unduhPdf(r); }));
        box.appendChild(doneBtn("Unduh JPG", "dl", "b o", function () { unduhJpg(r); }));
      }
    } else {
      box.appendChild(doneBtn("Cetak PDF", "print", "b", function () { cetakPdf(r); doneBack(); }));
    }
    dm.innerHTML = ""; dm.appendChild(box); dm.classList.remove("hide");
  }
  dm.addEventListener("click", function (e) { if (e.target === dm) doneBack(); });   // ketuk di luar popup = tutup

  var _svh = $("svh").onclick;
  $("svh").onclick = function () {
    if (!MQ.matches) return _svh.apply(this, arguments);
    var saved = false, sv0 = sv;
    sv = function () { saved = true; return sv0.apply(this, arguments); };   // sv hanya terpanggil bila validasi lolos dan data tersimpan
    try { _svh.apply(this, arguments); } finally { sv = sv0; }
    if (saved && cur) doneModal(role === "sa" ? "sa" : "sp", DB.rows.filter(function (x) { return x.id === cur.id; })[0] || cur);
  };

  /* ---- Notifikasi: bunyi beep 3x saat estimasi dikonfirmasi SA ----
     Aplikasi terbuka: beep 3x + getar. Aplikasi tertutup: notifikasi push (Firebase Cloud Messaging) dengan suara notifikasi bawaan HP + getar 4x.
     Nyala bila firebase-config.js terisi; tanpa itu, hanya beep saat aplikasi terbuka. */
  var PTK = "pushTok", PRG = "pushReg", PB, FBM = null, FBL = null, BEEPED = {}, AC = null, pTry = 0;
  function fcmOn() { return typeof FCM_CFG !== "undefined" && FCM_CFG && FCM_CFG.projectId && FCM_CFG.appId && FCM_CFG.vapidKey; }
  function pushOk() { return fcmOn() && "serviceWorker" in navigator && "Notification" in window && "PushManager" in window; }
  function audioOk() {   // dibuka lewat sentuhan pertama (aturan browser), setelah itu bebas berbunyi
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) {}
  }
  document.addEventListener("pointerdown", audioOk, { passive: true });
  function beep3() {
    audioOk();
    try {
      if (AC) {
        var t = AC.currentTime + 0.05;
        for (var i = 0; i < 3; i++, t += 0.38) {
          var o = AC.createOscillator(), g = AC.createGain();
          o.type = "sine"; o.frequency.value = 880;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.25);
        }
      }
      if (navigator.vibrate) navigator.vibrate([200, 170, 200, 170, 200]);
    } catch (e) {}
  }
  function alertDone(ids) {
    ids = ids.map(String).filter(function (id) { return !BEEPED[id]; });
    if (!ids.length) return;
    ids.forEach(function (id) { BEEPED[id] = 1; });
    beep3(); toast("Estimasi sudah dikonfirmasi SA");
  }
  function loadScript(u) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = u; s.onload = res; s.onerror = function () { rej(new Error("fb")); }; document.head.appendChild(s); });
  }
  function loadFb() {
    if (FBM) return Promise.resolve(FBM);
    if (FBL) return FBL;
    var base = "https://www.gstatic.com/firebasejs/10.12.2/";
    FBL = (window.firebase && firebase.messaging ? Promise.resolve() : loadScript(base + "firebase-app-compat.js").then(function () { return loadScript(base + "firebase-messaging-compat.js"); })).then(function () {
      if (!firebase.apps.length) firebase.initializeApp({ apiKey: FCM_CFG.apiKey, projectId: FCM_CFG.projectId, messagingSenderId: FCM_CFG.messagingSenderId, appId: FCM_CFG.appId });
      FBM = firebase.messaging();
      FBM.onMessage(function (p) { var d = (p && p.data) || {}; alertDone([d.id || "x"]); pChk = 0; checkProg(0); });   // aplikasi sedang terbuka
      return FBM;
    }).catch(function (e) { FBL = null; throw e; });
    return FBL;
  }
  function pushToken() {
    return loadFb().then(function (m) {
      return navigator.serviceWorker.ready.then(function (reg) { return m.getToken({ vapidKey: FCM_CFG.vapidKey, serviceWorkerRegistration: reg }); });
    }).then(function (t) { if (t) { try { localStorage.setItem(PTK, t); } catch (e) {} } return t; });
  }
  function pushSync(force) {   // daftarkan token + nomor estimasi yang belum dikonfirmasi ke server (hanya bila berubah)
    // mengembalikan Promise: "ok" bila terdaftar, selain itu teks penyebabnya (ditampilkan saat tombol ditekan)
    var t = ""; try { t = localStorage.getItem(PTK) || ""; } catch (e) {}
    if (!t) return Promise.resolve("Token notifikasi tidak terbentuk");
    if (ADM || USR) return Promise.resolve("Sedang login");
    if (!navigator.onLine) return Promise.resolve("Tidak ada internet");
    var ids = mine().filter(function (x) { return PST[x.id] !== 2; }).map(function (x) { return x.id; });
    if (!ids.length) return Promise.resolve("Tidak ada estimasi yang menunggu konfirmasi");
    var key = t + "|" + ids.join(","), last = ""; try { last = localStorage.getItem(PRG) || ""; } catch (e) {}
    if (!force && (key === last || Date.now() - pTry < 20000)) return Promise.resolve("ok");
    pTry = Date.now();
    return gsCall({ op: "push.reg", token: t, ids: ids }, 15000).then(function (d) {
      if (d && d.ok && d.off) return "Server belum siap (FCM_SA di Apps Script belum diisi)";
      if (d && d.ok) { try { localStorage.setItem(PRG, key); } catch (e) {} return "ok"; }
      return "Server menolak: " + ((d && d.error) || "tidak ada balasan");
    }).catch(function () { return "Tidak bisa terhubung ke server"; });
  }
  function pushEnable() {
    audioOk();
    Promise.resolve(Notification.requestPermission()).then(function (perm) {
      pushUI();
      if (perm !== "granted") { toast("Notifikasi tidak diizinkan"); return; }
      return pushToken().then(function (t) {
        if (!t) throw new Error("token kosong");
        return pushSync(true).then(function (r) {
          if (r === "ok") { beep3(); toast("Notifikasi aktif. HP akan berbunyi saat SA mengonfirmasi"); }
          else toast("Notifikasi belum aktif: " + r);
        });
      });
    }).catch(function (e) { toast("Gagal mengaktifkan notifikasi: " + String((e && (e.code || e.message)) || e).slice(0, 90)); });
  }
  function pushUI() {
    if (!PB) {
      PB = document.createElement("button"); PB.type = "button"; PB.id = "pushBtn"; PB.className = "b o";
      PB.style.cssText = "width:100%;margin:8px 0 0;display:none"; PB.textContent = "Aktifkan notifikasi saat dikonfirmasi SA"; PB.onclick = pushEnable;
      var mp = $("myProg"); if (mp && mp.parentNode) mp.parentNode.insertBefore(PB, mp.nextSibling);
    }
    PB.style.display = (!(ADM || USR) && mine().length && pushOk() && Notification.permission === "default") ? "" : "none";
  }
  setTimeout(function () {   // sudah pernah diizinkan: segarkan token, pasang penerima pesan, lalu daftarkan estimasi
    if (pushOk() && Notification.permission === "granted" && !(ADM || USR)) pushToken().then(function () { pushSync(); }).catch(function () {});
  }, 2500);
  setInterval(function () { if (!document.hidden && pushOk() && Notification.permission === "granted") pushSync(); }, 5000);

  renderHomeDash();
  syncMobileUI("h");
})();
