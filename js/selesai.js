/* Setelah simpan (berlaku di HP dan PC):
   - Sparepart: popup "Harga tersimpan" (Cetak PDF) lalu kembali ke daftar "Belum diisi".
   - SA: popup "Konfirmasi tersimpan" (hubungi mekanik, pesan customer, cetak PDF, Unduh) lalu kembali ke daftar "Siap dikonfirmasi".
   - Halaman detail SA: tombol Unduh, pilih PDF atau JPG (sebelum konfirmasi = semua part, sesudah = part yang belum diganti).
   Dimuat paling akhir, setelah sparepart-sa.js, pdf-estimasi.js, followup.js dan sync.js. */
(function () {
  /* ---- Halaman detail SA: tombol Unduh (pilih PDF / JPG). Sebelum konfirmasi = semua part sesuai estimasi; sesudah konfirmasi = part yang belum diganti ---- */
  var DLR = null;
  function saDlUI() {
    if (!DLR) {
      DLR = document.createElement("div"); DLR.id = "saDl"; DLR.style.display = "none";
      var b = document.createElement("button"); b.type = "button"; b.className = "b o";
      b.style.cssText = "margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px";
      b.onclick = function () {
        var r = cur && (DB.rows.filter(function (y) { return y.id === cur.id; })[0] || cur);
        if (r) unduhPilih(r);
      };
      DLR.appendChild(b);
      var ref = $("cetak"); ref.parentNode.insertBefore(DLR, ref.nextSibling);
    }
    var r = cur && (DB.rows.filter(function (y) { return y.id === cur.id; })[0] || cur), on = role === "sa" && !!r;
    DLR.style.display = on ? "" : "none";
    if (on) DLR.firstChild.innerHTML = ic("dl") + "Unduh" + (r.konfirm ? " (part belum diganti)" : "");
  }
  var _buka = buka;
  buka = function (r) { _buka(r); saDlUI(); };

  /* ---- Popup setelah simpan: Sparepart -> cetak PDF; SA -> hubungi mekanik, cetak, unduh. Setelah itu kembali ke daftar tab pertama ---- */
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
        box.appendChild(doneBtn("Unduh", "dl", "b o", function () { unduhPilih(r); }));
      }
    } else {
      box.appendChild(doneBtn("Cetak PDF", "print", "b", function () { cetakPdf(r); doneBack(); }));
    }
    dm.innerHTML = ""; dm.appendChild(box); dm.classList.remove("hide");
  }
  dm.addEventListener("click", function (e) { if (e.target === dm) doneBack(); });   // ketuk di luar popup = tutup

  var _svh = $("svh").onclick;
  $("svh").onclick = function () {
    var saved = false, sv0 = sv;
    sv = function () { saved = true; return sv0.apply(this, arguments); };   // sv hanya terpanggil bila validasi lolos dan data tersimpan
    try { _svh.apply(this, arguments); } finally { sv = sv0; }
    if (saved && cur) doneModal(role === "sa" ? "sa" : "sp", DB.rows.filter(function (x) { return x.id === cur.id; })[0] || cur);
  };
})();
