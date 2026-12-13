// Cloudflare Worker entry point. Static files in /public are served by Cloudflare directly;
// only /api/* and /uploads/* run this code. It reuses the handlers in /functions.
import * as products from '../functions/api/products.js';
import * as orders from '../functions/api/orders.js';
import * as login from '../functions/api/login.js';
import * as logout from '../functions/api/logout.js';
import * as uploads from '../functions/uploads/[id].js';
import {onRequest as adminGuard} from '../functions/api/admin/_middleware.js';
import * as aMe from '../functions/api/admin/me.js';
import * as aStats from '../functions/api/admin/stats.js';
import * as aProducts from '../functions/api/admin/products.js';
import * as aUpload from '../functions/api/admin/upload.js';
import * as aOrders from '../functions/api/admin/orders.js';
import * as aTest from '../functions/api/admin/test-sms.js';

const routes={
  '/api/products':products,'/api/orders':orders,'/api/login':login,'/api/logout':logout,
  '/api/admin/me':aMe,'/api/admin/stats':aStats,'/api/admin/products':aProducts,
  '/api/admin/upload':aUpload,'/api/admin/orders':aOrders,'/api/admin/test-sms':aTest,
};
const notFound=()=>new Response(JSON.stringify({error:'Not found'}),{status:404,headers:{'content-type':'application/json'}});

async function call(mod,method,ctx){
  const fn=mod['onRequest'+method[0]+method.slice(1).toLowerCase()]||mod.onRequest;
  return fn?fn(ctx):new Response(JSON.stringify({error:'Method not allowed'}),{status:405,headers:{'content-type':'application/json'}});
}

export default {
  async fetch(request,env,execCtx){
    const url=new URL(request.url);
    const path=url.pathname.replace(/\/+$/,'')||'/';
    const ctx={request,env,params:{},waitUntil:p=>execCtx.waitUntil(p),next:()=>notFound()};
    const m=path.match(/^\/uploads\/([a-z0-9]+)$/);
    if(m){ctx.params={id:m[1]};return call(uploads,request.method==='HEAD'?'GET':request.method,ctx)}
    const mod=routes[path];
    if(!mod)return notFound();
    const method=request.method==='HEAD'?'GET':request.method;
    if(path.startsWith('/api/admin/')){ctx.next=()=>call(mod,method,ctx);return adminGuard(ctx)}
    return call(mod,method,ctx);
  }
};
