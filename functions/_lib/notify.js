// Order alerts. Channels (any combination):
//   - Email via Resend (FREE, nothing to install): set RESEND_API_KEY + ALERT_EMAIL
//   - ntfy.sh push notification (free, needs the ntfy app): set NTFY_TOPIC
//   - Twilio text message (paid): set TWILIO_* + NOTIFY_PHONE
// Never throws: a failed alert must not break the customer's order.
const money=n=>'$'+(n/100).toFixed(2);

export function orderText(o){
  const lines=[
    `NEW ORDER ${o.id}`,
    ...o.items.map(i=>`${i.qty}x ${i.title} (${money(i.price_cents)})`),
    `TOTAL ${money(o.total_cents)}`,
    `${o.name}`,
    `${o.email}`,
    o.phone?`${o.phone}`:null,
    `Ship to: ${o.address.replace(/\s*\n\s*/g,', ')}`,
    o.notes?`Notes: ${o.notes.replace(/\s*\n\s*/g,' ')}`:null,
  ].filter(Boolean);
  return lines.join('\n').slice(0,1500);
}

async function sendTwilio(env,body){
  const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:tok,TWILIO_FROM:from,NOTIFY_PHONE:to}=env;
  if(!sid||!tok||!from||!to)return null; // not configured
  try{
    const base=env.TWILIO_API_BASE||'https://api.twilio.com';
    const r=await fetch(`${base}/2010-04-01/Accounts/${sid}/Messages.json`,{
      method:'POST',
      headers:{authorization:'Basic '+btoa(sid+':'+tok),'content-type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({To:to,From:from,Body:body})
    });
    if(!r.ok){const t=await r.text();console.error('Twilio error',r.status,t);let m=t;try{m=JSON.parse(t).message||t}catch{}return{ok:false,error:`Twilio said: ${m}`.slice(0,300)}}
    return{ok:true};
  }catch(e){console.error('SMS failed',e);return{ok:false,error:String(e.message||e)}}
}

async function sendNtfy(env,title,body){
  const topic=env.NTFY_TOPIC;if(!topic)return null; // not configured
  try{
    const base=(env.NTFY_SERVER||'https://ntfy.sh').replace(/\/$/,'');
    const r=await fetch(`${base}/${encodeURIComponent(topic)}`,{method:'POST',headers:{Title:title,Priority:'high',Tags:'package'},body});
    if(!r.ok){const t=await r.text();console.error('ntfy error',r.status,t);return{ok:false,error:`ntfy said: ${r.status} ${t}`.slice(0,300)}}
    return{ok:true};
  }catch(e){console.error('ntfy failed',e);return{ok:false,error:String(e.message||e)}}
}

async function sendEmail(env,title,body){
  const key=env.RESEND_API_KEY,to=env.ALERT_EMAIL;if(!key||!to)return null; // not configured
  try{
    const base=env.RESEND_API_BASE||'https://api.resend.com';
    const r=await fetch(`${base}/emails`,{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify({from:env.ALERT_FROM||'mkingstuff <onboarding@resend.dev>',to:[to],subject:title,text:body})});
    if(!r.ok){const t=await r.text();console.error('Resend error',r.status,t);let m=t;try{m=JSON.parse(t).message||t}catch{}return{ok:false,error:`Email service said: ${m}`.slice(0,300)}}
    return{ok:true};
  }catch(e){console.error('Email failed',e);return{ok:false,error:String(e.message||e)}}
}

// Sends to every configured channel. ok = at least one worked.
export async function sendAlert(env,title,body){
  const res=(await Promise.all([sendEmail(env,title,body),sendNtfy(env,title,body),sendTwilio(env,title+'\n'+body)])).filter(Boolean);
  if(!res.length)return{ok:false,error:'No alerts are set up yet. Add RESEND_API_KEY and ALERT_EMAIL (free) in your Cloudflare settings – see the README.'};
  const good=res.some(r=>r.ok);
  return good?{ok:true}:{ok:false,error:res.map(r=>r.error).join(' | ')};
}

export const notifyOrder=(env,order)=>sendAlert(env,`New order ${order.id} - ${money(order.total_cents)}`,orderText(order));
