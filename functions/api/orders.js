import {json,err,uid,clean} from '../_lib/util.js';
import {notifyOrder} from '../_lib/notify.js';
// Public: customer places an order. Prices are always taken from the database, never from the browser.
export async function onRequestPost({request,env,waitUntil}){
  let b;try{b=await request.json()}catch{return err('Bad request')}
  if(b.website)return json({ok:true,id:'MK-000000'}); // honeypot: bots fill this in
  const c=b.customer||{};
  const name=clean(c.name,100),email=clean(c.email,150),address=clean(c.address,400);
  if(!name||!/^\S+@\S+\.\S+$/.test(email)||!address)return err('Please fill in name, a valid email and address.');
  const items=(Array.isArray(b.items)?b.items:[]).slice(0,50);
  if(!items.length)return err('Your cart is empty.');
  const lines=[];let total=0;
  for(const it of items){
    const q=Math.floor(Number(it.q));if(!(q>=1&&q<=99))return err('Invalid quantity.');
    const p=await env.DB.prepare('SELECT * FROM products WHERE id=? AND active=1').bind(String(it.id)).first();
    if(!p)return err('An item in your cart is no longer available.',409);
    if(p.stock<q)return err(`Sorry, only ${Math.max(p.stock,0)} of "${p.title}" in stock.`,409);
    lines.push({p,q});total+=p.price_cents*q;
  }
  const id='MK-'+uid(6).toUpperCase();
  const st=[env.DB.prepare('INSERT INTO orders(id,created,status,name,email,phone,address,notes,total_cents) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,Date.now(),'pending',name,email,clean(c.phone,40),address,clean(c.notes,600),total)];
  for(const {p,q} of lines){
    st.push(env.DB.prepare('INSERT INTO order_items(order_id,product_id,title,price_cents,qty) VALUES(?,?,?,?,?)').bind(id,p.id,p.title,p.price_cents,q));
    st.push(env.DB.prepare('UPDATE products SET stock=stock-? WHERE id=?').bind(q,p.id));
  }
  await env.DB.batch(st);
  // text the shop owner (runs in the background so checkout stays fast)
  const alert=notifyOrder(env,{id,name,email,phone:clean(c.phone,40),address,notes:clean(c.notes,600),total_cents:total,items:lines.map(({p,q})=>({title:p.title,price_cents:p.price_cents,qty:q}))});
  waitUntil?waitUntil(alert):await alert;
  return json({ok:true,id,total:total/100});
}
