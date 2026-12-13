import {json} from '../../_lib/util.js';
export async function onRequestGet({env}){
  const o=await env.DB.prepare("SELECT COUNT(*) n, COALESCE(SUM(CASE WHEN status!='cancelled' THEN total_cents END),0) rev, SUM(status='pending') pend, SUM(CASE WHEN created>? THEN 1 ELSE 0 END) week FROM orders").bind(Date.now()-7*864e5).first();
  const p=await env.DB.prepare('SELECT COUNT(*) n, SUM(active=1 AND stock>0) live, SUM(active=1 AND stock<=0) out FROM products').first();
  const low=await env.DB.prepare('SELECT id,title,stock FROM products WHERE active=1 AND stock<=1 ORDER BY stock,title LIMIT 8').all();
  return json({orders:o.n,revenue:o.rev/100,pending:o.pend||0,week:o.week||0,products:p.n,live:p.live||0,out:p.out||0,low:low.results});
}
