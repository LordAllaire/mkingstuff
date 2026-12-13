import {json,productOut} from '../_lib/util.js';
export async function onRequestGet({env}){
  const {results}=await env.DB.prepare('SELECT * FROM products WHERE active=1 ORDER BY created DESC').all();
  return json({products:results.map(productOut)},200,{'cache-control':'public, max-age=15'});
}
