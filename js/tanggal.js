/* Kolom tanggal/bulan selalu dd/mm/yyyy */
/* ---- Kolom tanggal/bulan: selalu tampil dd/mm/yyyy (bulan: nama bulan), apa pun bahasa/region HP ---- */
(function(){
  var proto=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value");
  function upd(inp,sp){
    var v=inp.value;
    if(!v){sp.textContent=inp.type==="month"?"Pilih bulan":"dd/mm/yyyy";sp.classList.add("ph")}
    else{sp.textContent=inp.type==="month"?lpMonthName(v):fmtD(v);sp.classList.remove("ph")}
  }
  function enh(inp){
    if(inp.getAttribute("data-df"))return;
    inp.setAttribute("data-df","1");
    var w=document.createElement("div");w.className="dfw";
    inp.parentNode.insertBefore(w,inp);
    var sp=document.createElement("span");sp.className="dfv";
    w.appendChild(inp);w.appendChild(sp);
    Object.defineProperty(inp,"value",{get:function(){return proto.get.call(this)},set:function(v){proto.set.call(this,v);upd(inp,sp)},configurable:true});
    inp.addEventListener("input",function(){upd(inp,sp)});
    inp.addEventListener("change",function(){upd(inp,sp)});
    upd(inp,sp);
  }
  function scan(root){Array.prototype.forEach.call(root.querySelectorAll("input[type=date],input[type=month]"),enh)}
  scan(document);
  new MutationObserver(function(ms){
    ms.forEach(function(m){Array.prototype.forEach.call(m.addedNodes,function(n){
      if(n.nodeType!==1)return;
      if(n.matches&&n.matches("input[type=date],input[type=month]"))enh(n);
      scan(n);
    })});
  }).observe(document.body,{childList:true,subtree:true});
})();

