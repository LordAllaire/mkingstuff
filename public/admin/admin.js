const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$"+Number(n).toFixed(2);
const when=t=>new Date(t).toLocaleString([], {dateStyle:"medium",timeStyle:"short"});
let products=[],orders=[],editing=null,pendingImage=null;

async function api(path,opt={}){
  const r=await fetch("/api/"+path,{credentials:"same-origin",...opt,headers:{...(opt.body&&!(opt.body instanceof Blob)?{"content-type":"application/json"}:{}),...opt.headers}});
  const d=await r.json().catch(()=>({}));
  if(r.status===401&&path!=="login"){showLogin();throw new Error("Please log in")}
  if(!r.ok)throw new Error(d.error||"Request failed");
  return d;
}
function toast(m,bad){const t=$("#toast");t.textContent=m;t.className="toast show"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="toast",2200)}
const run=async(fn)=>{try{await fn()}catch(e){toast(e.message,true)}};

/* ---------- login ---------- */
function showLogin(){$("#app").hidden=true;$("#login").hidden=false}
async function boot(){
  try{await api("admin/me");$("#login").hidden=true;$("#app").hidden=false;await refreshAll()}
  catch{showLogin()}
}
$("#loginForm").onsubmit=async e=>{e.preventDefault();$("#loginErr").textContent="";
  try{await api("login",{method:"POST",body:JSON.stringify({password:$("#pw").value})});$("#pw").value="";boot()}
  catch(x){$("#loginErr").textContent=x.message}};
$("#logout").onclick=async()=>{await fetch("/api/logout",{method:"POST"});showLogin()};

/* ---------- tabs ---------- */
function tab(name){
  $$("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===name));
  ["dash","products","orders"].forEach(t=>$("#tab-"+t).hidden=t!==name);
  location.hash=name;
}
$$("#tabs button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
async function refreshAll(){
  await Promise.all([loadProducts(),loadOrders(),loadStats()]);
  const h=location.hash.slice(1);tab(["dash","products","orders"].includes(h)?h:"dash");
}

/* ---------- dashboard ---------- */
async function loadStats(){
  const s=await api("admin/stats");
  const pp=$("#pendPill");pp.hidden=!s.pending;pp.textContent=s.pending;
  $("#tab-dash").innerHTML=`<h1 class="page">Dashboard</h1>
  <div class="stats">
    <div class="stat"><span>Revenue</span><b>${money(s.revenue)}</b></div>
    <div class="stat"><span>Orders</span><b>${s.orders}</b></div>
    <div class="stat"><span>Pending</span><b>${s.pending}</b></div>
    <div class="stat"><span>Last 7 days</span><b>${s.week}</b></div>
    <div class="stat"><span>Live products</span><b>${s.live}</b></div>
    <div class="stat"><span>Sold out</span><b>${s.out}</b></div></div>
  <div class="panel"><h3>Recent orders</h3>${orders.slice(0,5).map(o=>`<div class="row-s"><span><b>${esc(o.id)}</b> · ${esc(o.name)}</span><span><span class="st ${o.status}">${o.status}</span> &nbsp; ${money(o.total)}</span></div>`).join("")||'<p class="muted">No orders yet.</p>'}</div>
  <div class="panel"><h3>Order alerts</h3><p class="muted" style="margin-bottom:10px">You get an email with the full order details every time someone orders.</p><button class="btn ghost small" id="testSms">Send test alert</button></div>
  <div class="panel"><h3>Low / out of stock</h3>${s.low.map(p=>`<div class="row-s"><span>${esc(p.title)}</span><span class="${p.stock<=0?'badge out':'muted'}">${p.stock<=0?"Sold out":p.stock+" left"}</span></div>`).join("")||'<p class="muted">Everything is stocked.</p>'}</div>`;
}

document.addEventListener("click",e=>{
  if(!e.target.closest("#testSms"))return;const b=e.target.closest("#testSms");b.disabled=true;b.textContent="Sending…";
  run(async()=>{try{await api("admin/test-sms",{method:"POST"});toast("Test alert sent!")}finally{b.disabled=false;b.textContent="Send test alert"}});
});

/* ---------- products ---------- */
async function loadProducts(){products=(await api("admin/products")).products;renderProducts()}
function renderProducts(){
  const q=($("#pq")?.value||"").toLowerCase();
  const list=products.filter(p=>!q||p.title.toLowerCase().includes(q)||p.type.toLowerCase().includes(q));
  const el=$("#tab-products");
  if(!$("#ptable")){el.innerHTML=`<div class="head"><h1>Products</h1><div class="tools"><input id="pq" placeholder="Search products"><button class="btn" id="addP">+ Add product</button></div></div><div id="ptable"></div>`;
    $("#pq").oninput=renderProducts;$("#addP").onclick=()=>openModal(null)}
  $("#ptable").innerHTML=list.length?`<table><thead><tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>${list.map(p=>`<tr>
    <td class="thumb">${p.image?`<img src="${esc(p.image)}" alt="">`:'<div class="ph">No img</div>'}</td>
    <td><div class="t">${esc(p.title)}</div><div class="muted">${esc(p.type)}</div></td>
    <td>${p.compare?`<s class="muted">${money(p.compare)}</s> `:""}${money(p.price)}</td>
    <td><input class="stockin" type="number" min="0" value="${p.stock}" data-stock="${esc(p.id)}" aria-label="Stock"></td>
    <td>${!p.active?'<span class="badge off">Hidden</span>':p.stock<=0?'<span class="badge out">Sold out</span>':'<span class="badge">Live</span>'}</td>
    <td class="act"><button class="btn ghost small" data-edit="${esc(p.id)}">Edit</button><button class="btn danger small" data-del="${esc(p.id)}">Delete</button></td></tr>`).join("")}</tbody></table>`
    :'<div class="panel muted">No products yet. Click “Add product” to create one.</div>';
}
const saveBody=(p,over={})=>JSON.stringify({...p,...over});
document.addEventListener("change",e=>{
  const s=e.target.closest("[data-stock]");if(!s)return;
  const p=products.find(x=>x.id===s.dataset.stock);
  run(async()=>{await api("admin/products",{method:"PUT",body:saveBody(p,{stock:Number(s.value)})});toast("Stock updated");await Promise.all([loadProducts(),loadStats()])});
});
document.addEventListener("click",e=>{
  const ed=e.target.closest("[data-edit]"),de=e.target.closest("[data-del]");
  if(ed)openModal(products.find(x=>x.id===ed.dataset.edit));
  if(de){const p=products.find(x=>x.id===de.dataset.del);
    if(confirm(`Delete "${p.title}"? This can't be undone. (Tip: untick “Show on store” to hide it instead.)`))
      run(async()=>{await api("admin/products?id="+encodeURIComponent(p.id),{method:"DELETE"});toast("Deleted");await Promise.all([loadProducts(),loadStats()])})}
});

/* ---------- product modal + image upload ---------- */
const f=()=>$("#pForm");
function setPrev(url){const p=$("#imgPrev");p.style.backgroundImage=url?`url("${url}")`:"";p.textContent=url?"":"No image"}
function openModal(p){
  editing=p;pendingImage=p?.image||null;$("#pErr").textContent="";
  $("#mTitle").textContent=p?"Edit product":"Add product";
  const F=f().elements;
  F.title.value=p?.title||"";F.type.value=p?.type||"";F.stock.value=p?p.stock:1;F.price.value=p?p.price:"";
  F.compare.value=p?.compare??"";F.desc.value=p?.desc||"";F.active.checked=p?p.active:true;
  setPrev(pendingImage);$("#file").value="";$("#modal").hidden=false;F.title.focus();
}
const closeModal=()=>$("#modal").hidden=true;
$("#mClose").onclick=$("#mCancel").onclick=closeModal;
$("#modal").addEventListener("mousedown",e=>{if(e.target.id==="modal")closeModal()});
$("#rmImg").onclick=()=>{pendingImage=null;setPrev(null);$("#file").value=""};

// Resize in the browser so uploads are small and fast
async function shrink(file){
  const bmp=await createImageBitmap(file);
  const max=1200,sc=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
  for(const q of [.88,.78,.65,.5]){const b=await new Promise(r=>c.toBlob(r,"image/jpeg",q));if(b.size<1_000_000||q===.5)return b}
}
$("#file").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  $("#imgHint").textContent="Uploading…";
  try{
    const blob=await shrink(file);
    const d=await api("admin/upload",{method:"POST",headers:{"content-type":"image/jpeg"},body:blob});
    pendingImage=d.url;setPrev(d.url);$("#imgHint").textContent="Image ready ("+Math.round(blob.size/1024)+" KB). Remember to save.";
  }catch(x){$("#imgHint").textContent=x.message;toast(x.message,true)}
};
f().onsubmit=async e=>{
  e.preventDefault();const F=f().elements,btn=$("#pSave");btn.disabled=true;$("#pErr").textContent="";
  const body={title:F.title.value,type:F.type.value,price:F.price.value,compare:F.compare.value,stock:F.stock.value,desc:F.desc.value,active:F.active.checked,image:pendingImage};
  try{
    if(editing)await api("admin/products",{method:"PUT",body:JSON.stringify({...body,id:editing.id})});
    else await api("admin/products",{method:"POST",body:JSON.stringify(body)});
    closeModal();toast("Saved");await Promise.all([loadProducts(),loadStats()]);
  }catch(x){$("#pErr").textContent=x.message}
  btn.disabled=false;
};

/* ---------- orders ---------- */
const STATUSES=["pending","paid","shipped","completed","cancelled"];
async function loadOrders(){orders=(await api("admin/orders")).orders;renderOrders()}
function renderOrders(){
  const el=$("#tab-orders");
  if(!$("#olist")){el.innerHTML=`<div class="head"><h1>Orders</h1><div class="tools"><select id="ofilter"><option value="">All statuses</option>${STATUSES.map(s=>`<option>${s}</option>`).join("")}</select><button class="btn ghost" id="csv">Export CSV</button></div></div><div id="olist"></div>`;
    $("#ofilter").onchange=renderOrders;$("#csv").onclick=exportCsv}
  const st=$("#ofilter").value;const list=orders.filter(o=>!st||o.status===st);
  const open=new Set($$("#olist details[open]").map(d=>d.dataset.id));
  $("#olist").innerHTML=list.map(o=>`<details class="order" data-id="${esc(o.id)}" ${open.has(o.id)?"open":""}>
    <summary><b>${esc(o.id)}</b><span>${esc(o.name)} <span class="muted">· ${when(o.created)}</span></span><span class="st ${o.status}">${o.status}</span><b>${money(o.total)}</b></summary>
    <div class="body"><div><h4>Items</h4>${o.items.map(i=>`<div class="row-s"><span>${esc(i.title)} × ${i.qty}</span><span>${money(i.price*i.qty)}</span></div>`).join("")}
      <div class="statusrow"><label>Status</label><select data-ostatus="${esc(o.id)}">${STATUSES.map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></div>
      ${o.status==="cancelled"?'<p class="hint">Cancelled – stock was returned.</p>':'<p class="hint">Cancelling returns the items to stock.</p>'}</div>
      <div><h4>Customer</h4><p><b>${esc(o.name)}</b><br><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>${o.phone?`<br>${esc(o.phone)}`:""}</p>
      <h4 style="margin-top:12px">Ship to</h4><pre>${esc(o.address)}</pre>${o.notes?`<h4 style="margin-top:12px">Notes</h4><pre>${esc(o.notes)}</pre>`:""}</div></div></details>`).join("")||'<div class="panel muted">No orders yet. They\'ll show up here when customers check out.</div>';
}
document.addEventListener("change",e=>{
  const s=e.target.closest("[data-ostatus]");if(!s)return;
  run(async()=>{try{await api("admin/orders",{method:"PATCH",body:JSON.stringify({id:s.dataset.ostatus,status:s.value})});toast("Order updated")}finally{await Promise.all([loadOrders(),loadProducts(),loadStats()])}});
});
function exportCsv(){
  const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  const rows=[["Order","Date","Status","Name","Email","Phone","Address","Items","Total"]];
  orders.forEach(o=>rows.push([o.id,new Date(o.created).toISOString(),o.status,o.name,o.email,o.phone,o.address,o.items.map(i=>i.qty+"x "+i.title).join("; "),o.total.toFixed(2)]));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.download="orders.csv";a.click();
}
boot();
