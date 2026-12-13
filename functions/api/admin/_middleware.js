import {err} from '../../_lib/util.js';
import {checkToken,getCookie} from '../../_lib/auth.js';
export async function onRequest(ctx){
  if(!(await checkToken(ctx.env,getCookie(ctx.request,'mk_admin'))))return err('Not logged in',401);
  const m=ctx.request.method;
  if(m!=='GET'&&m!=='HEAD'){ // CSRF: same-origin only
    const o=ctx.request.headers.get('origin');
    if(o&&o!==new URL(ctx.request.url).origin)return err('Bad origin',403);
  }
  return ctx.next();
}
