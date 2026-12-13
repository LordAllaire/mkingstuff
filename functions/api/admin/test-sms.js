import {json} from '../../_lib/util.js';
import {sendAlert} from '../../_lib/notify.js';
export async function onRequestPost({env}){
  const r=await sendAlert(env,'mkingstuff test','Order alerts are working!');
  return json(r,r.ok?200:400);
}
