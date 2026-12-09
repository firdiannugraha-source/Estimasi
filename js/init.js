/* Watermark versi dan pendaftaran service worker (PWA) */
try{localStorage.removeItem("acc")}catch(e){}   /* buang sisa hash akun versi lama dari perangkat */
try{document.getElementById("wm").textContent="v"+APP_VER+" Firdian Nugraha"}catch(e){}
/* PWA: daftarkan service worker (hanya jalan di https / localhost) */
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})})}
