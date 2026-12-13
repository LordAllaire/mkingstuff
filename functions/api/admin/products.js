import {json,err,uid,cents,clean,slug,productOut} from '../../_lib/util.js';
export async function onRequestGet({env}){
  const {results}=await env.DB.prepare('SELECT * FROM products ORDER BY created DESC').all();
  return json({products:results.map(productOut)});
}
function parse(b){
  const title=clean(b.title,160),type=clean(b.type,60);
  const price=Number(b.price),compare=b.compare===''||b.compare==null?null:Number(b.compare),stock=Math.floor(Number(b.stock));
  if(!title||!type)return{error:'Title and type are required.'};
  if(!(price>=0)||price>100000)return{error:'Enter a valid price.'};
  if(compare!==null&&!(compare>=0))return{error:'Enter a valid compare-at price.'};
  if(!(stock>=0)||stock>100000)return{error:'Enter a valid stock number.'};
  const image=b.image?String(b.image):null;
  if(image&&!/^\/uploads\/[a-z0-9]+$|^https:\/\/[^\s"'<>]+$/i.test(image))return{error:'Bad image URL.'};
  return{v:{title,type,price_cents:cents(price),compare_cents:compare===null?null:cents(compare),description:clean(b.desc,4000),image,stock,active:b.active===false?0:1}};
}
export async function onRequestPost({request,env}){
  let b;try{b=await request.json()}catch{return err('Bad request')}
  const {v,error}=parse(b);if(error)return err(error);
  const id=slug(v.title)+'-'+uid(4);
  await env.DB.prepare('INSERT INTO products(id,title,type,price_cents,compare_cents,description,image,stock,active,created) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .bind(id,v.title,v.type,v.price_cents,v.compare_cents,v.description,v.image,v.stock,v.active,Date.now()).run();
  return json({ok:true,id});
}
export async function onRequestPut({request,env}){
  let b;try{b=await request.json()}catch{return err('Bad request')}
  if(!b.id)return err('Missing id');
  const {v,error}=parse(b);if(error)return err(error);
  const r=await env.DB.prepare('UPDATE products SET title=?,type=?,price_cents=?,compare_cents=?,description=?,image=?,stock=?,active=? WHERE id=?')
    .bind(v.title,v.type,v.price_cents,v.compare_cents,v.description,v.image,v.stock,v.active,String(b.id)).run();
  return r.meta.changes?json({ok:true}):err('Product not found',404);
}
export async function onRequestDelete({request,env}){
  const id=new URL(request.url).searchParams.get('id');if(!id)return err('Missing id');
  const old=await env.DB.prepare('SELECT image FROM products WHERE id=?').bind(id).first();
  await env.DB.prepare('DELETE FROM products WHERE id=?').bind(id).run();
  // clean up the uploaded image if no other product uses it
  if(old?.image?.startsWith('/uploads/')){
    const iid=old.image.slice(9);
    const used=await env.DB.prepare('SELECT 1 FROM products WHERE image=?').bind(old.image).first();
    if(!used)await env.DB.prepare('DELETE FROM images WHERE id=?').bind(iid).run();
  }
  return json({ok:true});
}
