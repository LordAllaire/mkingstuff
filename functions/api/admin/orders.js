import {json,err} from '../../_lib/util.js';
const STATUSES=['pending','paid','shipped','completed','cancelled'];
export async function onRequestGet({env}){
  const {results:o}=await env.DB.prepare('SELECT * FROM orders ORDER BY created DESC LIMIT 300').all();
  const {results:it}=await env.DB.prepare('SELECT * FROM order_items WHERE order_id IN (SELECT id FROM orders ORDER BY created DESC LIMIT 300)').all();
  return json({orders:o.map(r=>({id:r.id,created:r.created,status:r.status,name:r.name,email:r.email,phone:r.phone,address:r.address,notes:r.notes,total:r.total_cents/100,
    items:it.filter(i=>i.order_id===r.id).map(i=>({id:i.product_id,title:i.title,price:i.price_cents/100,qty:i.qty}))}))});
}
export async function onRequestPatch({request,env}){
  let b;try{b=await request.json()}catch{return err('Bad request')}
  if(!STATUSES.includes(b.status))return err('Bad status');
  const o=await env.DB.prepare('SELECT status FROM orders WHERE id=?').bind(String(b.id)).first();
  if(!o)return err('Order not found',404);
  if(o.status==='cancelled'&&b.status!=='cancelled')return err('Cancelled orders cannot be reopened (stock was already returned).');
  const st=[env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind(b.status,b.id)];
  if(b.status==='cancelled'&&o.status!=='cancelled'){ // put stock back
    const {results}=await env.DB.prepare('SELECT product_id,qty FROM order_items WHERE order_id=?').bind(b.id).all();
    for(const i of results)st.push(env.DB.prepare('UPDATE products SET stock=stock+? WHERE id=?').bind(i.qty,i.product_id));
  }
  await env.DB.batch(st);
  return json({ok:true});
}
