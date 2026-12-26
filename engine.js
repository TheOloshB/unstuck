const DAY=864e5;
const toN=s=>Date.parse(s+'T00:00:00Z')/DAY;
const toS=n=>new Date(n*DAY).toISOString().slice(0,10);
function addMonths(s,m){const[y,mo,d]=s.split('-').map(Number);const last=new Date(Date.UTC(y,mo+m,0)).getUTCDate();return new Date(Date.UTC(y,mo-1+m,Math.min(d,last))).toISOString().slice(0,10)}
function deadlines(letters,notice){const a=addMonths(letters,4),b=toS(toN(notice)+60);return{inventory:a,creditor:a>b?a:b,petition:addMonths(letters,12)}}
const TASKS=[
['A','Banks','Date-of-death balance letter',10,[]],
['B','Law firm','Home appraisal',14,[]],
['C','Court','File inventory (DE-160)',3,['A','B']],
['D','Court','Creditor claim period ends',0,[]],
['E','Family','Beneficiaries confirm addresses',5,[]],
['F','Law firm','Prepare final petition',14,['C','D','E']],
['G','Court','Hearing and order',45,['F']],
['H','Family','Distribute inheritance (Executor)',7,['G']]
].map(([id,lane,name,days,deps])=>({id,lane,name,days,deps}));
function run(st,extra={}){const asOf=toN(st.asOf),dl=deadlines(st.letters,st.notice),out={};
 for(const t of TASKS){
  if(t.id==='D'){const f=toN(dl.creditor);out.D={finish:f,done:asOf>=f};continue}
  if(st.done[t.id]){out[t.id]={finish:toN(st.done[t.id]),done:true};continue}
  const start=Math.max(asOf,...t.deps.map(d=>out[d].finish));
  out[t.id]={finish:start+t.days+(st.delays[t.id]||0)+(extra[t.id]||0),done:false}}
 return out}
function slack(st,base,id,target){for(let d=1;d<=800;d++)if(run(st,{[id]:d})[target].finish>base[target].finish)return d-1;return Infinity}
function analyse(st){const s=run(st),dl=deadlines(st.letters,st.notice);
 const rows=TASKS.map((t,i)=>{const r={...t,...s[t.id],order:i};
  r.actionable=!r.done&&t.id!=='D'&&t.deps.every(d=>s[d].done);
  if(!r.done&&t.id!=='D'){let spare=slack(st,s,t.id,'H');
   for(const[target,date]of[['C',dl.inventory],['F',dl.petition]])if(!s[target].done){const f=slack(st,s,t.id,target);if(f<Infinity)spare=Math.min(spare,f+toN(date)-s[target].finish)}
   r.spare=spare}
  return r});
 const blocker=rows.filter(r=>r.actionable).sort((a,b)=>a.spare-b.spare||a.finish-b.finish||a.order-b.order)[0];
 const path=[];let id='H';while(id){path.unshift(id);const t=TASKS.find(x=>x.id===id);id=[...t.deps].sort((a,b)=>s[b].finish-s[a].finish)[0]}
 return{rows,blocker,path,deadlines:dl,distribution:toS(s.H.finish),inventoryFinish:toS(s.C.finish)}}
function fee(c){if(c>1e9)return null;let left=c,total=0;for(const[size,rate]of[[1e7,4],[1e7,3],[8e7,2],[9e8,1]]){const part=Math.min(left,size);total+=part*rate;left-=part}return Math.round(total/100)}
function split(cents,pcts){const raw=pcts.map(p=>cents*p/100),out=raw.map(Math.floor);let rest=cents-out.reduce((a,b)=>a+b,0);
 raw.map((v,i)=>[v-out[i],i]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).forEach(([,i])=>{if(rest>0){out[i]++;rest--}});return out}
function distribute(e){const sum=a=>a.reduce((n,x)=>n+Math.round(x.value*100),0);
 const gross=sum(e.assets),debts=sum(e.debts),costs=Math.round(e.costs*100),comp=fee(gross);
 if(comp===null)return{error:'Manual review required'};
 const net=gross-debts-costs-2*comp,gifts=sum(e.gifts),residue=net-gifts;
 const total=e.shares.reduce((n,s)=>n+s.pct,0);
 if(net<0||residue<0||Math.abs(total-100)>1e-9)return{error:'Manual legal review required'};
 const parts=split(residue,e.shares.map(s=>s.pct));
 return{gross,debts,costs,comp,net,gifts,residue,shares:e.shares.map((s,i)=>({...s,cents:parts[i]}))}}
function readWill(text){const who='(?:my \\w+, )?([A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)*)';
 const ex=text.match(new RegExp('appoint '+who+', as executor'));
 const gifts=[...text.matchAll(new RegExp('I give \\$(\\d[\\d,]*(?:\\.\\d\\d)?) to '+who,'g'))].map(m=>({name:m[2],value:Number(m[1].replace(/,/g,'')),quote:m[0]}));
 const shares=[...text.matchAll(new RegExp('(\\d+(?:\\.\\d+)?)% to '+who,'g'))].map(m=>({name:m[2],pct:Number(m[1]),quote:m[0]}));
 return{executor:ex?{name:ex[1],quote:ex[0]}:null,gifts,shares}}
if(typeof module!=='undefined')module.exports={addMonths,deadlines,analyse,fee,split,distribute,readWill};
