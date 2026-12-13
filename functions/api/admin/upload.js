import {json,err,uid} from '../../_lib/util.js';
const OK=['image/jpeg','image/png','image/webp'];
export async function onRequestPost({request,env}){
  const mime=(request.headers.get('content-type')||'').split(';')[0];
  if(!OK.includes(mime))return err('Only JPG, PNG or WebP images.');
  const buf=new Uint8Array(await request.arrayBuffer());
  if(!buf.length||buf.length>1_200_000)return err('Image too large (max ~1.2MB after resize).');
  let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode(...buf.subarray(i,i+0x8000));
  const id=uid(14);
  await env.DB.prepare('INSERT INTO images(id,mime,data,created) VALUES(?,?,?,?)').bind(id,mime,btoa(bin),Date.now()).run();
  return json({ok:true,url:'/uploads/'+id});
}
