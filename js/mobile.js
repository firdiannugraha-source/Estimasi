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

  $("menuBtnTop").onclick = function(){ $("menuBtn").click(); };            // buka sidebar (semua menu tetap ada)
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
  $("dashSeeAll").onclick   = function(){ openRole("db"); };

  function itemTotal(it){ return (Number(it.harga)||0) * (Number(it.qty)||1); }

  window.renderHomeDash = function(){
    var logged = !!(ADM||USR);
    $("qLoginTxt").textContent = logged ? (SES.u || "Aktif") + " · Keluar" : "Login Akun";
    $("dashAnon").hidden = logged;
    $("kpiGrid").hidden = !logged;
    $("secRecent").hidden = !logged;
    if (!logged) return;

    var rows = (typeof DB!=="undefined" && DB.rows) ? DB.rows : [];
    var now = new Date(), ym = now.getFullYear() + "-" + ("0"+(now.getMonth()+1)).slice(-2);
    var monthCount = 0, waitCount = 0, saReady = 0, monthVal = 0;
    rows.forEach(function(r){
      var thisMonth = String(r.tgl||"").indexOf(ym) === 0, items = r.items || [], unpriced = false;
      if (thisMonth) monthCount++;
      items.forEach(function(it){ if (!(Number(it.harga)||0)) unpriced = true; if (thisMonth) monthVal += itemTotal(it); });
      if (unpriced || !items.length) waitCount++; else saReady++;
    });
    $("kpiTotal").textContent = rows.length;
    $("kpiMonth").textContent = "Bulan ini: " + monthCount;
    $("kpiWait").textContent = waitCount;
    $("kpiSa").textContent = saReady;
    $("kpiVal").textContent = "Rp " + rp(monthVal);

    var rec = $("homeRecent");
    if (!rows.length) { rec.innerHTML = '<div class="recent-empty">Belum ada data estimasi. Ketuk tombol <b>+</b> di tengah bawah untuk membuat estimasi baru.</div>'; return; }
    var sorted = rows.slice().sort(function(a,b){
      return String(b.tgl||"").localeCompare(String(a.tgl||"")) || ((Number(b.id)||0)-(Number(a.id)||0));
    }).slice(0,5);
    rec.innerHTML = sorted.map(function(r){
      var its = r.items || [], total = 0, unpriced = 0;
      its.forEach(function(it){ if (!(Number(it.harga)||0)) unpriced++; total += itemTotal(it); });
      return '<div class="recent-row" data-id="'+esc(r.id)+'"><div class="recent-main"><div class="recent-nopol">'+esc(r.nopol||"-")
        +' <span class="recent-tipe">'+esc(r.tipe||"")+'</span></div><div class="recent-meta">'+esc(r.tgl||"")+' · '+its.length+' part'
        +(total?' · Rp '+rp(total):'')+'</div></div><span class="recent-badge '+(unpriced?'st-wait':'st-ok')+'">'
        +(unpriced ? unpriced+' blm harga' : 'Siap SA')+'</span></div>';
    }).join("");
    Array.prototype.forEach.call(rec.querySelectorAll(".recent-row"), function(row){ row.onclick = function(){ openRole("sp"); }; });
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
