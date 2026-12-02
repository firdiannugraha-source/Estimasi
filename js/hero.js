/* Beranda: slide hero otomatis */
var slides=[
  {img:"img/hero-1.jpg",pos:"38% 62%",title:"Daihatsu Rocky, SUV Kompak yang Tangguh",desc:"Tampilan sporty dan siap menghadapi berbagai medan, didukung servis berkala presisi di Astrido Rejeki Daihatsu."},
  {img:"img/hero-2.jpg",title:"New Terios, Sahabat Petualang",desc:"SUV 7 penumpang yang andal untuk perjalanan keluarga maupun petualangan jauh."},
  {img:"img/hero-3.jpg",title:"All New Xenia, Sahabat Keluarga",desc:"MPV favorit keluarga dengan kenyamanan optimal dan performa mesin yang handal."},
  {img:"img/hero-4.jpg",title:"Daihatsu Sigra, MPV Ekonomis",desc:"Lapang, irit, dan terjangkau, dirawat dengan suku cadang asli Daihatsu."},
  {img:"img/hero-5.jpg",title:"All New Ayla, Lincah dan Efisien",desc:"City car yang irit bahan bakar dan gesit untuk mobilitas harian di perkotaan."},
  {img:"img/hero-6.jpg",title:"New Luxio, Tangguh untuk Keluarga dan Usaha",desc:"Kabin luas dan bandel untuk keluarga besar maupun kebutuhan usaha, dirawat dengan suku cadang asli Daihatsu."},
  {img:"img/hero-7.jpg",title:"Gran Max Pick Up, Andalan Usaha",desc:"Bak lega dan mesin bandel yang siap menunjang bisnis Anda setiap hari."}
];
var curSlide=0, slideTimer;
function gid(i){return document.getElementById(i)}
function renderSlide(idx,manual,instant){
  idx=(idx+slides.length)%slides.length; curSlide=idx;
  var s=slides[idx], bn=document.querySelector(".hero-banner");
  function apply(){
    gid("heroImg").src=s.img; gid("heroImg").alt=s.title; gid("heroImg").style.objectPosition=s.pos||"";
    gid("heroBlur").style.backgroundImage='url("'+s.img+'")';
    document.querySelector(".hero-title").textContent=s.title;
    document.querySelector(".hero-desc").textContent=s.desc;
    bn.classList.remove("fade");
  }
  if(instant)apply(); else {bn.classList.add("fade");setTimeout(apply,300)}
  Array.prototype.forEach.call(gid("dots").children,function(d,i){d.classList.toggle("active",i===idx)});
  if(manual){clearInterval(slideTimer);slideTimer=setInterval(nextSlide,5000)}
}
function nextSlide(){renderSlide(curSlide+1)}
slides.forEach(function(s,i){
  var d=document.createElement("button");d.type="button";d.className="dot";d.setAttribute("aria-label","Slide "+(i+1));
  d.onclick=function(){renderSlide(i,true)};gid("dots").appendChild(d);
});
(function(){var x0=null,st=document.querySelector(".hero-banner");
  st.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});
  st.addEventListener("touchend",function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)renderSlide(curSlide+(dx<0?1:-1),true)},{passive:true});
})();
slideTimer=setInterval(nextSlide,5000);
renderSlide(0,false,true);

