const crypto=require('crypto');
const sign=(id,secret)=>crypto.createHmac('sha256',secret).update(id).digest('base64url');
function workspace(req,secret){const m=/(?:^|;\s*)ws=([0-9a-f-]{36})\.([\w-]+)/.exec(req.headers.cookie||'');if(!m)return null;
 const a=Buffer.from(m[2]),b=Buffer.from(sign(m[1],secret));return a.length===b.length&&crypto.timingSafeEqual(a,b)?m[1]:null}
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&!Number.isNaN(Date.parse(v));
const named=(a,k)=>Array.isArray(a)&&a.length<=20&&a.every(x=>obj(x)&&typeof x.name==='string'&&num(x[k]));
function valid(s){return obj(s)&&s.v===2&&JSON.stringify(s).length<=50000&&[s.asOf,s.letters,s.notice].every(date)
 &&obj(s.done)&&Object.values(s.done).every(date)&&obj(s.delays)&&Object.values(s.delays).every(n=>num(n)&&n<=3650)
 &&named(s.assets,'value')&&named(s.gifts,'value')&&named(s.shares,'pct')&&Array.isArray(s.debts)&&s.debts.every(x=>obj(x)&&num(x.value))&&num(s.costs)
 &&obj(s.mail)&&['bank','appraiser','court','family'].every(k=>obj(s.mail[k])&&typeof s.mail[k].text==='string'&&num(s.mail[k].version)&&['Needs attorney review','Approved','Logged'].includes(s.mail[k].status))
 &&Array.isArray(s.audit)&&s.audit.length<=200&&s.audit.every(x=>obj(x)&&typeof x.time==='string'&&typeof x.action==='string')}
module.exports=async(req,res)=>{
 const send=(code,body)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(body))};
 const{SUPABASE_URL:url,SUPABASE_SECRET_KEY:key,SESSION_SECRET:secret}=process.env;
 if(!url||!key||!secret)return send(503,{error:'Server storage is not configured'});
 const db=async(path,init={})=>{const r=await fetch(`${url}/rest/v1/${path}`,{...init,signal:AbortSignal.timeout(8000),headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:`Bearer ${key}`}:{}),'Content-Type':'application/json',...init.headers}});if(!r.ok)throw new Error('db '+r.status);const t=await r.text();return t?JSON.parse(t):null};
 try{let id=workspace(req,secret);
  if(req.method==='GET'){if(!id){id=crypto.randomUUID();res.setHeader('Set-Cookie',`ws=${id}.${sign(id,secret)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`)}
   const rows=await db(`unstuck_state?workspace_id=eq.${id}&select=data`);return send(200,{state:rows[0]?.data??null})}
  if(req.method!=='PUT')return send(405,{error:'Method not allowed'});
  let host='';try{host=new URL(req.headers.origin).host}catch{}
  if(host!==req.headers.host)return send(403,{error:'Wrong origin'});
  if(!id)return send(401,{error:'No session'});
  let body=req.body;if(typeof body==='string')body=JSON.parse(body);
  if(!body||!valid(body.state))return send(400,{error:'Invalid data'});
  await db('unstuck_state',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({workspace_id:id,data:body.state,updated_at:new Date().toISOString()})});
  await db('unstuck_audit',{method:'POST',body:JSON.stringify({workspace_id:id,action:String(body.state.audit[0]?.action||'Reset demo').slice(0,200)})});
  return send(200,{ok:true});
 }catch(e){console.error(e.message);return send(500,{error:'Could not reach storage'})}};
