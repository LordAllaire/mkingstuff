import {json,err} from '../_lib/util.js';
import {makeToken,safeEqual,sessionCookie} from '../_lib/auth.js';
export async function onRequestPost({request,env}){
  if(!env.ADMIN_PASSWORD)return err('ADMIN_PASSWORD is not set on the server',500);
  let b;try{b=await request.json()}catch{return err('Bad request')}
  await new Promise(r=>setTimeout(r,400)); // slow down password guessing
  if(!safeEqual(b.password||'',env.ADMIN_PASSWORD))return err('Wrong password',401);
  const secure=new URL(request.url).protocol==='https:';
  return json({ok:true},200,{'set-cookie':sessionCookie(await makeToken(env),secure)});
}
