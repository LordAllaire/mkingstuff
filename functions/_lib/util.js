export const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
export const err=(msg,status=400)=>json({error:msg},status);
export const uid=(n=10)=>{const a=crypto.getRandomValues(new Uint8Array(n));return [...a].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('')};
export const cents=v=>Math.round(Number(v)*100);
export const clean=(s,max=500)=>String(s??'').trim().slice(0,max);
export const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'product';
export function productOut(r){return{id:r.id,title:r.title,type:r.type,price:r.price_cents/100,compare:r.compare_cents?r.compare_cents/100:null,desc:r.description,image:r.image||null,stock:r.stock,soldOut:r.stock<=0,active:!!r.active}}
