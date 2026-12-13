// Stateless signed-cookie auth. Secret = ADMIN_PASSWORD (set as a Cloudflare secret).
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hmac(secret,msg){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))}
export function safeEqual(a,b){a=String(a);b=String(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
export async function makeToken(env,days=7){const exp=Date.now()+days*864e5;return exp+'.'+await hmac('session:'+env.ADMIN_PASSWORD,String(exp))}
export async function checkToken(env,token){
  if(!env.ADMIN_PASSWORD||!token)return false;
  const [exp,sig]=String(token).split('.');if(!exp||!sig||Number(exp)<Date.now())return false;
  return safeEqual(sig,await hmac('session:'+env.ADMIN_PASSWORD,exp));
}
export const getCookie=(req,name)=>{const m=(req.headers.get('cookie')||'').match(new RegExp('(?:^|; )'+name+'=([^;]*)'));return m?m[1]:null};
export const sessionCookie=(token,secure=true)=>`mk_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${7*86400}${secure?'; Secure':''}`;
export const clearCookie='mk_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';
