/* Pembantu UI, drawer menu, perpindahan menu (openRole) */
var MEK=["INDRA","ARYA","FIRDIAN","SUTRISNA","RINANDA","FIRMAN"],SA=["MAR'ANDI"];
var $=function(i){return document.getElementById(i)};
var selM=[], selSA="", selD=[], role="sp", all=[], cur=null, filt=0;

function toast(m){var t=$("toast");t.textContent=m;t.className="t v";setTimeout(function(){t.className="t"},2500)}
function rp(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,".")}

function show(id){
  ["vm","vs","vf","vst","vdb","vlp","vopl","vpkl"].forEach(function(x){$(x).classList.toggle("hide", x!==id)});
  $("tf").classList.toggle("on", id==="vf");
  $("tm").classList.toggle("on", id==="vm");
  $("ts").classList.toggle("on", id==="vs" && role==="sp");
  $("ta").classList.toggle("on", id==="vs" && role==="sa");
  document.body.classList.toggle("vs-on",id==="vs");
  if(id==="vs"){$("lst").classList.remove("hide");$("det").classList.add("hide");applyRole()}
}

function chips(el,list,multi){
  el.innerHTML="";
  list.forEach(function(v){
    var b=document.createElement("button");b.type="button";b.textContent=v;
    b.onclick=function(){
      if(multi){var i=selM.indexOf(v);i<0?selM.push(v):selM.splice(i,1);b.classList.toggle("on")}
      else{selSA=selSA===v?"":v;Array.prototype.forEach.call(el.children,function(c){c.classList.toggle("on",c.textContent===selSA)})}
    };
    el.appendChild(b);
  });
}

function addSaran(){
  var box=$("sr"), n=box.children.length+1;
  var d=document.createElement("div");d.className="s";
  d.innerHTML='<span>'+n+'</span><input class="caps" placeholder="Nama part" autocapitalize="characters" autocomplete="off"><button type="button">×</button>';
  capsInput(d.querySelector("input"));
  /* mengetik di baris terakhir -> otomatis muncul baris berikutnya */
  d.querySelector("input").addEventListener("input",function(){
    if(this.value.trim()&&box.lastElementChild===d)addSaran();
  });
  d.lastChild.onclick=function(){d.remove();Array.prototype.forEach.call(box.children,function(x,i){x.firstChild.textContent=i+1});if(!box.children.length)addSaran()};
  box.appendChild(d);
}

function navSet(o){
  $("navDrawer").classList.toggle("open",o);$("navScrim").classList.toggle("open",o);
  $("navDrawer").setAttribute("aria-hidden",o?"false":"true");$("menuBtn").setAttribute("aria-expanded",o?"true":"false");
  if(o)document.body.style.overflow="hidden";
  else if($("srcSheet").classList.contains("hide"))document.body.style.overflow="";
}
$("menuBtn").onclick=function(){navSet(!$("navDrawer").classList.contains("open"))};
$("navScrim").onclick=function(){navSet(false)};
Array.prototype.forEach.call(document.querySelectorAll("#navDrawer .dropdown-item,#navDrawer .nav-search"),function(b){b.addEventListener("click",function(){navSet(false)})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&$("navDrawer").classList.contains("open"))navSet(false)});
(function(){var x0=null,d=$("navDrawer");
  d.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});
  d.addEventListener("touchend",function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(dx<-50)navSet(false)},{passive:true});
})();

var panelOpen=false;
function animScroll(target){
  var from=window.pageYOffset,t0=null,D=600;
  function dest(){return typeof target==="function"?target():target}
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){window.scrollTo(0,dest());return}
  function st(t){if(t0===null)t0=t;var to=dest(),p=Math.min((t-t0)/D,1),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;window.scrollTo(0,from+(to-from)*e);if(p<1)requestAnimationFrame(st);else setTimeout(function(){window.scrollTo(0,dest())},60)}
  requestAnimationFrame(st);
}
function isMobileUI(){return !!(window.matchMedia&&window.matchMedia("(max-width:767px)").matches)}
function setRoleUI(r){
  [["th","h"],["tm","m"],["ts","sp"],["ta","sa"],["tf","fu"],["tdb","db"],["tlp","lp"],["topl","opl"],["tpkl","pkl"],["tst","st"]].forEach(function(p){$(p[0]).classList.toggle("on",p[1]===r)});
  $("roleTitle").innerHTML={h:"",m:ic("wrench")+"Mekanik",sp:ic("box")+"Sparepart",sa:ic("user")+"Service Advisor",fu:ic("phone")+"Follow Up",db:ic("db")+"Database",lp:ic("clip")+"Laporan",opl:ic("box")+"Laporan Penjualan OPL",pkl:ic("user")+"PKL",st:ic("gear")+"Pengaturan"}[r];
}
function openRole(r){
  if(!perm(r)){if(!(ADM||USR))lgOpen();else toast("Akun Anda tidak punya akses ke menu ini");return}
  if(r==="m")show("vm");else if(r==="fu"){show("vf");fuRender()}else if(r==="db"){show("vdb");dbRender()}else if(r==="lp"){show("vlp");lpRender()}else if(r==="opl"){show("vopl");oplOpen()}else if(r==="pkl"){show("vpkl");pkOpen()}else if(r==="st"){show("vst");stGate()}else{role=r;show("vs");muat()}
  setRoleUI(r);
  var v=$(r==="m"?"vm":r==="fu"?"vf":r==="db"?"vdb":r==="lp"?"vlp":r==="opl"?"vopl":r==="pkl"?"vpkl":r==="st"?"vst":"vs");v.classList.remove("view-in");void v.offsetWidth;v.classList.add("view-in");
  panelOpen=true;$("panel").classList.add("open");
  if(typeof syncMobileUI==="function")syncMobileUI(r);
  if(isMobileUI())window.scrollTo(0,0);   /* HP: panel menggantikan beranda */
  else animScroll(function(){return $("panel").getBoundingClientRect().top+window.pageYOffset});
}
function goHome(){
  panelOpen=false;$("panel").classList.remove("open");setRoleUI("h");
  if(typeof syncMobileUI==="function")syncMobileUI("h");
  if(isMobileUI())window.scrollTo(0,0);else animScroll(0);
}

$("th").onclick=goHome;
$("home").onclick=goHome;
$("tm").onclick=function(){openRole("m")};
$("ts").onclick=function(){openRole("sp")};
$("ta").onclick=function(){openRole("sa")};
$("tf").onclick=function(){openRole("fu")};
$("tdb").onclick=function(){openRole("db")};
$("tlp").onclick=function(){openRole("lp")};
$("topl").onclick=function(){openRole("opl")};
$("tpkl").onclick=function(){openRole("pkl")};
$("tst").onclick=function(){openRole("st")};
function openFromLink(e){e.preventDefault();openRole("m")}
$("heroLink").onclick=openFromLink;
$("brandHome").onclick=function(e){e.preventDefault();goHome()};
setRoleUI("h");
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function num(v){return parseInt(String(v||"").replace(/\D/g,""))||0}
