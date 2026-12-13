import {json} from '../_lib/util.js';
import {clearCookie} from '../_lib/auth.js';
export const onRequestPost=()=>json({ok:true},200,{'set-cookie':clearCookie});
