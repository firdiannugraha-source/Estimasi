/* Service worker Estimasi Part - Astrido Rejeki Daihatsu
   Strategi: jaringan dulu dan selalu cek ke server (tanpa cache HTTP 10 menit GitHub Pages) supaya perubahan langsung terpakai; cache hanya cadangan saat offline.
   Panggilan ke Google Apps Script tidak pernah dicache. */
var CACHE="estimasi-part-v3.2.2";
var SHELL=[
  "./",
  "index.html",
  "mobile.html",
  "manifest.json",
  "css/style.css",
  "js/core.js",
  "js/database.js",
  "js/followup.js",
  "js/hero.js",
  "js/init.js",
  "js/laporan.js",
  "js/login.js",
  "js/manpower.js",
  "js/mekanik.js",
  "js/opl.js",
  "js/pdf-estimasi.js",
  "js/pdf-img.js",
  "js/pencarian.js",
  "js/pengaturan.js",
  "js/pkl.js",
  "js/sparepart-sa.js",
  "js/sync.js",
  "js/tanggal.js",
  "js/ui.js",
  "mobile/mobile.css",
  "mobile/mobile.js",
  "mobile/ui.js",
  "mobile/login.js",
  "mobile/sync.js",
  "img/apple-touch-icon.png",
  "img/favicon.png",
  "img/hero-1.jpg",
  "img/hero-2.jpg",
  "img/hero-3.jpg",
  "img/hero-4.jpg",
  "img/hero-5.jpg",
  "img/hero-6.jpg",
  "img/hero-7.jpg",
  "img/logo.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png"
];
var CDN=["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.concat(CDN).map(function(u){return c.add(u).catch(function(){})}));
  }).then(function(){return self.skipWaiting()}));
});

self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});

self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET")return;
  var u=new URL(req.url);
  if(u.hostname==="script.google.com"||u.hostname.endsWith("googleusercontent.com"))return;
  var sameOrigin=u.origin===location.origin, isCdn=CDN.indexOf(req.url)>=0;
  if(!sameOrigin&&!isCdn)return;
  e.respondWith(
    fetch(req,{cache:"no-cache"}).then(function(res){
      if(res&&(res.ok||res.type==="opaque")){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(req,cp)})}
      return res;
    }).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(m){
        return m||(req.mode==="navigate"?caches.match("index.html"):Response.error());
      });
    })
  );
});
