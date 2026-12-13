const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const money=n=>"$"+Number(n).toFixed(2);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const page=document.body.dataset.page;
let PRODUCTS=[], LIVE=false;
const imgOf=p=>p.image||placeholder(p);

async function loadProducts(){
  try{const r=await fetch("/api/products");if(!r.ok)throw 0;PRODUCTS=(await r.json()).products;LIVE=true}
  catch{PRODUCTS=SAMPLE_PRODUCTS.map(p=>({...p,stock:p.soldOut?0:1}))}
}

/* ---------- cart (localStorage) ---------- */
const Cart={
  get(){try{return JSON.parse(localStorage.getItem("cart")||"[]")}catch{return[]}},
  set(c){try{localStorage.setItem("cart",JSON.stringify(c))}catch{} Cart.badge()},
  add(id,q=1){const p=PRODUCTS.find(x=>x.id===id);const c=Cart.get();const l=c.find(x=>x.id===id);
    const max=p?p.stock:99;if((l?l.q:0)+q>max){toast("Only "+max+" in stock");return false}
    l?l.q+=q:c.push({id,q});Cart.set(c);return true},
  setQty(id,q){Cart.set(Cart.get().map(x=>x.id===id?{...x,q}:x).filter(x=>x.q>0))},
  clear(){Cart.set([])},
  count(){return Cart.get().reduce((a,x)=>a+x.q,0)},
  badge(){const b=$(".bubble");if(!b)return;const n=Cart.count();b.textContent=n;b.style.display=n?"flex":"none"}
};
function toast(m){const t=$(".toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1800)}

/* ---------- shared header / footer ---------- */
const ic={
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cart:'<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 12H6.2L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};
/* highlight the right tab: Home / Catalog / Graphics Cards / Power Supplies.
   `type` = the product category currently being viewed (from ?type= or the product page). */
function setActive(type){
  const key=page==="home"?"home":(page==="collection"||page==="product")?(type?"type:"+type:"catalog"):"";
  $$("#nav a").forEach(a=>a.classList.toggle("active",a.dataset.key===key));
}
function renderChrome(){
  const types=["Graphics Card","Power Supply"];
  document.body.insertAdjacentHTML("afterbegin",`
  <div class="announce">Welcome to our store</div>
  <header class="header">
    <div class="row">
      <a class="logo" href="index.html" aria-label="mkingstuff home"><img src="img/logo-mark.svg" alt="" width="34" height="34"><b class="wm">mking<span>stuff</span></b></a>
      <nav class="nav" id="nav">
        <a href="index.html" data-key="home">Home</a>
        <a href="collection.html" data-key="catalog">Catalog</a>
        <a href="collection.html?type=Graphics%20Card" data-key="type:Graphics Card">Graphics Cards</a>
        <a href="collection.html?type=Power%20Supply" data-key="type:Power Supply">Power Supplies</a>
      </nav>
      <div class="actions">
        <button aria-label="Search" id="searchBtn">${ic.search}</button>
        <a href="cart.html" aria-label="Cart">${ic.cart}<span class="bubble"></span></a>
        <button class="menu-btn" aria-label="Menu" id="menuBtn">${ic.menu}</button>
      </div>
    </div>
    <form class="search-bar" id="searchBar" action="collection.html"><input name="q" placeholder="Search products" aria-label="Search"></form>
  </header>`);
  document.body.insertAdjacentHTML("beforeend",`
  <footer>
    <div class="f-top"><a class="logo" href="index.html" style="margin-bottom:4px"><img src="img/logo-mark.svg" alt="" width="34" height="34"><b class="wm">mking<span>stuff</span></b></a><h2>Join our email list</h2><p>Get exclusive deals and early access to new products.</p>
      <form class="signup" onsubmit="event.preventDefault();toast('Thanks for signing up!');this.reset()"><input type="email" required placeholder="Email" aria-label="Email"><button aria-label="Sign up">→</button></form></div>
    <div class="f-bottom"><div class="in"><span>© ${new Date().getFullYear()} mkingstuff</span>
      <div class="links"><a href="#">Privacy policy</a><a href="#">Refund policy</a><a href="#">Terms of service</a></div>
      <div class="social"><a href="#">Facebook</a><a href="#">Instagram</a><a href="#">YouTube</a><a href="#">TikTok</a><a href="#">X</a></div></div></div>
  </footer><div class="toast"></div>`);
  $("#menuBtn").onclick=()=>$("#nav").classList.toggle("open");
  $("#searchBtn").onclick=()=>{$("#searchBar").classList.toggle("open");$("#searchBar input").focus()};
  Cart.badge();
  setActive(new URLSearchParams(location.search).get("type")||"");
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;
  if(Cart.add(b.dataset.add,1)){toast("Added to cart");const bb=$(".bubble");bb.classList.remove("pop");void bb.offsetWidth;bb.classList.add("pop")}});

/* ---------- product card ---------- */
function card(p){
  const badge=p.soldOut?'<span class="badge out">Sold out</span>':p.compare?'<span class="badge">Sale</span>':'';
  return `<div class="card"><a class="cover" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.title)}"></a><div class="img"><img src="${esc(imgOf(p))}" alt="${esc(p.title)}" loading="lazy">${badge}</div>
   ${p.soldOut?'':`<button class="quick" data-add="${esc(p.id)}" aria-label="Quick add">+ Add</button>`}<div class="info"><span class="title">${esc(p.title)}</span><span class="price">${p.compare?`<s>${money(p.compare)}</s>`:''}${money(p.price)}</span></div></div>`;
}

/* ---------- pages ---------- */
function home(){ $("#featured").innerHTML=PRODUCTS.length?PRODUCTS.slice(0,8).map(card).join(""):'<p class="empty" style="grid-column:1/-1">No products yet.</p>'; }

function collection(){
  const params=new URLSearchParams(location.search);
  const typeEl=$("#type"),sortEl=$("#sort");
  [...new Set(PRODUCTS.map(p=>p.type))].forEach(t=>typeEl.insertAdjacentHTML("beforeend",`<option>${esc(t)}</option>`));
  typeEl.value=params.get("type")||""; $("#q").value=params.get("q")||"";
  const draw=()=>{
    const t=typeEl.value;
    // keep the URL and the highlighted tab in sync with the dropdown
    const u=new URL(location.href);t?u.searchParams.set("type",t):u.searchParams.delete("type");history.replaceState(null,"",u);setActive(t);
    $("h2").textContent=t==="Graphics Card"?"Graphics Cards":t==="Power Supply"?"Power Supplies":t||"Catalog";
    let l=PRODUCTS.filter(p=>(!t||p.type===t)&&(!$("#q").value||p.title.toLowerCase().includes($("#q").value.toLowerCase())));
    const s=sortEl.value;
    if(s==="low")l.sort((a,b)=>a.price-b.price); if(s==="high")l.sort((a,b)=>b.price-a.price); if(s==="az")l.sort((a,b)=>a.title.localeCompare(b.title));
    $("#count").textContent=l.length+" product"+(l.length===1?"":"s");
    $("#grid").innerHTML=l.length?l.map(card).join(""):'<p class="empty" style="grid-column:1/-1">No products found.</p>';
  };
  [sortEl,typeEl].forEach(e=>e.onchange=draw); $("#q").oninput=draw; draw();
}

function product(){
  const p=PRODUCTS.find(x=>x.id===new URLSearchParams(location.search).get("id"));
  if(!p){$("#pdp").innerHTML='<div class="empty" style="grid-column:1/-1"><h3>Product not found</h3><br><a class="btn" href="collection.html">Back to catalog</a></div>';return}
  setActive(p.type);
  document.title=p.title+" – mkingstuff";
  let qty=1;
  $("#pdp").innerHTML=`
   <div class="gallery"><div class="main"><img src="${esc(imgOf(p))}" alt="${esc(p.title)}"></div></div>
   <div class="pdp-info"><span style="opacity:.7">${esc(p.type)}</span><h1>${esc(p.title)}</h1>
    <div class="price">${p.compare?`<s>${money(p.compare)}</s>`:''}${money(p.price)}</div>
    ${p.soldOut?'':`<div class="qty"><button id="m" aria-label="Decrease">−</button><span id="q">1</span><button id="pl" aria-label="Increase">+</button></div>`}
    <button class="btn block" id="add" ${p.soldOut?'disabled style="opacity:.5;cursor:not-allowed"':''}>${p.soldOut?'Sold out':'Add to cart'}</button>
    <div class="desc"><p>${esc(p.desc).replace(/\n/g,'<br>')}</p></div>
    <ul class="specs"><li><b>Condition</b><span>Used – tested &amp; working</span></li><li><b>Warranty</b><span>30 days</span></li><li><b>Shipping</b><span>Ships in 1–2 business days</span></li><li><b>Returns</b><span>30-day returns</span></li></ul></div>`;
  if(!p.soldOut){
    $("#m").onclick=()=>{qty=Math.max(1,qty-1);$("#q").textContent=qty};
    $("#pl").onclick=()=>{qty=Math.min(p.stock,qty+1);$("#q").textContent=qty};
    $("#add").onclick=()=>{if(Cart.add(p.id,qty))toast("Added to cart")};
  }
  $("#related").innerHTML=PRODUCTS.filter(x=>x.id!==p.id).slice(0,4).map(card).join("");
}

const cartLines=()=>Cart.get().map(l=>({...l,p:PRODUCTS.find(x=>x.id===l.id)})).filter(l=>l.p&&!l.p.soldOut);
function cart(){
  const draw=()=>{
    const lines=cartLines();
    if(!lines.length){$("#cart").innerHTML='<div class="empty"><h3>Your cart is empty</h3><br><a class="btn" href="collection.html">Continue shopping</a></div>';return}
    const total=lines.reduce((a,l)=>a+l.p.price*l.q,0);
    $("#cart").innerHTML=lines.map(l=>`<div class="cart-row"><img src="${esc(imgOf(l.p))}" alt="">
      <div><a href="product.html?id=${encodeURIComponent(l.p.id)}">${esc(l.p.title)}</a><br><button class="rm" data-rm="${esc(l.id)}">Remove</button></div>
      <div class="qty"><button data-d="${esc(l.id)}">−</button><span>${l.q}</span><button data-u="${esc(l.id)}">+</button></div>
      <div class="price line-total">${money(l.p.price*l.q)}</div></div>`).join("")+
     `<div class="cart-total"><div class="price">Estimated total: ${money(total)}</div><p style="opacity:.7">Shipping and taxes are confirmed after you place the order.</p>
      <a class="btn" href="checkout.html">Check out</a></div>`;
    $$("[data-rm]").forEach(b=>b.onclick=()=>{Cart.setQty(b.dataset.rm,0);draw()});
    $$("[data-d]").forEach(b=>b.onclick=()=>{const l=Cart.get().find(x=>x.id===b.dataset.d);Cart.setQty(l.id,l.q-1);draw()});
    $$("[data-u]").forEach(b=>b.onclick=()=>{if(Cart.add(b.dataset.u,1))draw()});
  };
  draw();
}

function checkout(){
  const lines=cartLines();
  if(!lines.length){$("#co").innerHTML='<div class="empty" style="grid-column:1/-1"><h3>Your cart is empty</h3><br><a class="btn" href="collection.html">Continue shopping</a></div>';return}
  const total=lines.reduce((a,l)=>a+l.p.price*l.q,0);
  $("#summary").innerHTML=lines.map(l=>`<div class="sum-row"><span>${esc(l.p.title)} × ${l.q}</span><span>${money(l.p.price*l.q)}</span></div>`).join("")+`<div class="sum-row total"><span>Total</span><span>${money(total)}</span></div><p style="opacity:.7;font-size:.8rem;margin-top:8px">We'll email you to confirm shipping cost and payment.</p>`;
  $("#orderForm").onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.target),btn=$("#placeBtn"),msg=$("#formMsg");
    btn.disabled=true;btn.textContent="Placing order…";msg.textContent="";
    try{
      const r=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
        items:Cart.get().map(l=>({id:l.id,q:l.q})),website:f.get("website"),
        customer:{name:f.get("name"),email:f.get("email"),phone:f.get("phone"),address:f.get("address"),notes:f.get("notes")}})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.error||"Something went wrong");
      Cart.clear();
      $("#co").innerHTML=`<div class="done" style="grid-column:1/-1"><h2>Thank you!</h2><p>Your order <b>${esc(d.id)}</b> was placed. We'll email <b>${esc(f.get("email"))}</b> shortly to confirm shipping and payment.</p><a class="btn" href="index.html">Back to the shop</a></div>`;
    }catch(x){
      msg.textContent=LIVE?x.message:"Orders only work once the site is deployed with its backend.";
      btn.disabled=false;btn.textContent="Place order";
    }
  };
}

(async()=>{
  renderChrome();
  await loadProducts();
  ({home,collection,product,cart,checkout})[page]?.();
  setActive(new URLSearchParams(location.search).get("type")||(page==="product"?$(".pdp-info span")?.textContent:""));
})();
