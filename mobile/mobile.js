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
    $("secMore").hidden = !list.length;
    $("menuMore").hidden = avail.length <= first.length;
    $("menuMore").textContent = menuAll ? "Ringkas \u2039" : "Selengkapnya \u203a";
    Array.prototype.forEach.call($("homeMenu").querySelectorAll(".menu-tile"), function(t){ t.onclick = function(){ openRole(t.getAttribute("data-r")); }; });
  }

  window.renderHomeDash = function(){
    var logged = !!(ADM||USR);
    $("qLoginTxt").textContent = logged ? (SES.u || "Aktif") + " · Keluar" : "Login Akun";
    $("dashAnon").hidden = logged;
    $("kpiGrid").hidden = !logged;
    renderHomeMenu();
    if (!logged) return;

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
  renderHomeDash();
  syncMobileUI("h");
})();
