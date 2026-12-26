const test=require('node:test'),a=require('node:assert/strict'),h=require('./api/state.js');
Object.assign(process.env,{SUPABASE_URL:'http://db',SUPABASE_SECRET_KEY:'k',SESSION_SECRET:'s'});
const rows=new Map();
global.fetch=async(u,i={})=>{let out='';if(i.method==='POST'){const b=JSON.parse(i.body);if(u.endsWith('unstuck_state'))rows.set(b.workspace_id,b.data)}else{const id=u.match(/eq\.([^&]+)/)[1];out=JSON.stringify(rows.has(id)?[{data:rows.get(id)}]:[])}return{ok:true,text:async()=>out}};
const call=async(method,headers={},body)=>{const res={h:{},setHeader(k,v){this.h[k]=v},end(t){this.body=JSON.parse(t)}};await h({method,headers:{host:'x',...headers},body},res);return res};
const m={text:'t',version:1,status:'Approved'};
const state={v:2,asOf:'2026-12-26',letters:'2026-09-14',notice:'2026-10-01',done:{},delays:{},assets:[],gifts:[],shares:[],debts:[],costs:0,mail:{bank:m,appraiser:m,court:m,family:m},audit:[]};
test('saves, loads, isolates and rejects',async()=>{
 const one=(await call('GET')).h['Set-Cookie'].split(';')[0],two=(await call('GET')).h['Set-Cookie'].split(';')[0];
 const good={cookie:one,origin:'https://x'};
 a.equal((await call('PUT',good,{state})).statusCode,200);
 a.equal((await call('GET',{cookie:one})).body.state.v,2);
 a.equal((await call('GET',{cookie:two})).body.state,null);
 a.equal((await call('PUT',{...good,origin:'https://evil'},{state})).statusCode,403);
 a.equal((await call('PUT',{...good,cookie:one.slice(0,-2)+'zz'},{state})).statusCode,401);
 a.equal((await call('PUT',good,{state:{v:2}})).statusCode,400)});
