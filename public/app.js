const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const usd=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
const WILL='I, Margaret Ellison, of Los Angeles County, California, declare this to be my will. I appoint my son, Daniel Ellison, as executor. I give $25,000 to my niece, Clara Voss. I give the rest of my estate as follows: 50% to Daniel Ellison, 30% to my daughter, Sofia Ellison, and 20% to Harbor Light Literacy Fund.';
const LETTER='To the bank,\n\nI am writing about the estate of Margaret Ellison, who died on 2026-07-06. Please send a letter stating the balance of her accounts on that date. We need it to file the estate inventory, due 2027-01-14.\n\nThank you,\nPriya Raman, attorney for the estate';
const KINDS={bank:['Bank request',LETTER],
appraiser:['Appraiser follow-up','To the appraiser,\n\nI am writing to ask about the appraisal of the home in the estate of Margaret Ellison. Please tell us the date we can expect your report.\n\nThank you,\nPriya Raman'],
court:['Court cover letter','To the clerk of the court,\n\nEnclosed for review is the inventory (DE-160) in the estate of Margaret Ellison. Please tell us if anything further is needed.\n\nRespectfully,\nPriya Raman'],
family:['Family update','Dear family,\n\nWe are sorry for your loss. We are still working through the steps for the estate. We will write again when the next step is complete.\n\nWarmly,\nPriya Raman']};
const newMail=()=>Object.fromEntries(Object.entries(KINDS).map(([k,[,text]])=>[k,{text,version:1,status:'Needs attorney review'}]));
let kind='bank';
const fresh=()=>({v:2,asOf:'2026-12-26',letters:'2026-09-14',notice:'2026-10-01',done:{},delays:{},
assets:[['Home',850000],['Brokerage',210000],['Bank account',64000],['Vehicle',18000]].map(([name,value])=>({name,value})),
debts:[{value:240000},{value:9500},{value:4300}],costs:2500,
gifts:[{name:'Clara Voss',value:25000}],shares:[{name:'Daniel Ellison',pct:50},{name:'Sofia Ellison',pct:30},{name:'Harbor Light Literacy Fund',pct:20}],
mail:newMail(),willApproved:false,audit:[]});
let st;try{st=JSON.parse(localStorage.getItem('unstuck'));if(!st||st.v!==2||!st.mail||!Array.isArray(st.assets)||!Array.isArray(st.audit))throw 0}catch{st=fresh()}
let sim={id:'A',days:0},draftWill=null;
let server=false,queue=Promise.resolve();
const mode=m=>{const el=$('mode');if(el)el.textContent=m};
const push=()=>{const body=JSON.stringify({state:{...st,audit:st.audit.slice(0,200)}});mode('Saving...');
queue=queue.then(()=>fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body})).then(r=>{if(!r.ok)throw 0;mode('Saved to server')}).catch(()=>mode('Server save failed. Kept in this browser.'))};
const save=()=>{try{localStorage.setItem('unstuck',JSON.stringify(st))}catch{}if(server)push()};
async function connect(){try{const r=await fetch('/api/state');if(!r.ok)throw 0;const d=await r.json();server=true;
if(d.state){st=d.state;try{localStorage.setItem('unstuck',JSON.stringify(st))}catch{}render()}else push();mode('Saved to server')}catch{mode('Saved in this browser only')}}
const log=(action)=>st.audit.unshift({time:new Date().toISOString(),action});
let timer;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2500)}
function commit(action){log(action);save();render();toast(action)}
function timeline(r){const start=Date.parse(st.asOf)/864e5,end=Math.max(start+1,...r.rows.map(t=>t.finish));
return'<h3>Timeline</h3><p><small>Select an open task to test a delay.</small></p>'+r.rows.map(t=>{const from=Math.max(start,...t.deps.map(d=>r.rows.find(x=>x.id===d).finish)),left=t.id==='D'?0:Math.max(0,(from-start)/(end-start)*100),width=Math.max(1,(t.finish-start)/(end-start)*100-left);
return`<button class="row" data-pick="${t.id}" ${t.done||t.id==='D'?'disabled':''}><span>${esc(t.name)}</span><span class="track"><i class="${t.done?'done':r.path.includes(t.id)?'crit':''}" style="margin-left:${left}%;width:${t.done?1:width}%"></i></span><small>${new Date(t.finish*864e5).toISOString().slice(0,10)}</small></button>`}).join('')+'<p><small>Dark bars are on the critical path.</small></p>'}

function board(){const r=E(st),b=r.blocker,late=b&&b.spare<0;
const count=r.rows.filter(t=>t.done).length;
$('board').innerHTML=`<p><label>${count} of ${r.rows.length} steps complete<br><progress max="${r.rows.length}" value="${count}"></progress></label></p>`+(b?`<h2>Waiting on ${esc(b.lane)}: ${esc(b.name)}</h2><p><span class="tag ${late?'late':b.spare<7?'wait':'ok'}">${late?`${-b.spare} day(s) late`:`${b.spare} day(s) to spare`}</span></p><button class="primary" data-done="${b.id}">Mark "${esc(b.name)}" complete</button>`
:`<h2>${st.done.H?'Estate distributed':'Waiting for the legal creditor period to end'}</h2>`)+
`<div class="grid"><p>Projected distribution<br><span class="big">${r.distribution}</span></p><p>Inventory due (8800)<br><span class="big">${r.deadlines.inventory}</span></p><p>Creditor period ends (9100)<br><span class="big">${r.deadlines.creditor}</span></p><p>Final petition due (12200)<br><span class="big">${r.deadlines.petition}</span></p></div>
<small>Verify with counsel and the local court. Durations are estimates.</small><p>Critical path: ${r.path.map(i=>esc(r.rows.find(t=>t.id===i).name)).join(' → ')}${r.path.includes('D')?'. A legal waiting period controls the end date.':''}</p>
<label>As of <input type="date" id="asof" value="${st.asOf}"></label><div class="grid">`+
['Court','Law firm','Banks','Family'].map(l=>`<div><h3>${l}</h3>${r.rows.filter(t=>t.lane===l).map(t=>{const waits=t.deps.filter(d=>!r.rows.find(x=>x.id===d).done);return`<p><b>${esc(t.name)}</b><br><small>${t.done?'Done':t.id==='D'?'Legal waiting period':waits.length?'Waiting for '+waits.map(d=>esc(r.rows.find(x=>x.id===d).name)).join(', '):'Ready'} · ${t.done?'':'finishes '}${new Date(t.finish*864e5).toISOString().slice(0,10)}</small><br>${st.done[t.id]?`<button data-reopen="${t.id}">Reopen</button>`:t.actionable?`<button data-done="${t.id}">Complete</button>`:''}</p>`}).join('')}</div>`).join('')+'</div>'+timeline(r)}

function simulator(){const before=E(st),after=E({...st,delays:{...st.delays,[sim.id]:(st.delays[sim.id]||0)+sim.days}});
const warn=[['Inventory',after.inventoryFinish,after.deadlines.inventory],['Final petition',new Date(after.rows.find(t=>t.id==='F').finish*864e5).toISOString().slice(0,10),after.deadlines.petition]].filter(([,f,d])=>f>d);
$('sim').innerHTML=`<h2>Delay simulator</h2><label>Task <select id="simtask">${before.rows.filter(t=>t.id!=='D'&&!t.done).map(t=>`<option value="${t.id}" ${t.id===sim.id?'selected':''}>${esc(t.lane+': '+t.name)}</option>`).join('')}</select></label> <label>Delay days <input type="range" id="simdays" min="0" max="60" value="${sim.days}"> <output>${sim.days}</output></label> <span>${[7,14,30].map(n=>`<button data-days="${n}">+${n} days</button>`).join(' ')}</span>
<table><tr><th></th><th>Before</th><th>After</th></tr><tr><td>Inventory finishes</td><td>${before.inventoryFinish}</td><td>${after.inventoryFinish}</td></tr><tr><td>Distribution</td><td>${before.distribution}</td><td>${after.distribution}</td></tr></table>
${warn.map(([n,f,d])=>`<p class="late tag">Warning: ${n} would finish ${f}, after its ${d} deadline</p>`).join('')}
<p><button id="apply" ${sim.days?'':'disabled'}>Apply delay</button> <button id="discard">Discard</button> <button id="clear">Clear saved delays</button></p>`}

function money(){const d=distribute(st);
$('money').innerHTML=`<h2>Assets and distribution</h2><div class="grid">${st.assets.map((a,i)=>`<label>${esc(a.name)} ($)<br><input type="number" min="0" data-asset="${i}" value="${a.value}"></label>`).join('')}</div>`+
(d.error?`<p class="late tag">${d.error}</p>`:`<table><tr><th>Beneficiary</th><th>Amount</th></tr>${st.gifts.map(g=>`<tr><td>${esc(g.name)} (gift)</td><td>${usd(g.value*100)}</td></tr>`).join('')}${d.shares.map(s=>`<tr><td>${esc(s.name)}<details><summary>Why this amount?</summary>Gross ${usd(d.gross)}, minus debts ${usd(d.debts)}, costs ${usd(d.costs)}, attorney ${usd(d.comp)} and executor ${usd(d.comp)} leaves ${usd(d.net)}. Minus gifts ${usd(d.gifts)} leaves ${usd(d.residue)}. ${s.pct}% of that is ${usd(s.cents)}.</details></td><td>${usd(s.cents)}</td></tr>`).join('')}</table>`)+
'<small>Compensation: Prob. Code 10810, on gross assets for this demo. Real cases may adjust for gains, losses and receipts. Verify with counsel and the local court.</small>'}

function letter(){const l=st.mail[kind];$('letter').innerHTML=`<h2>Letters</h2><label>Type <select id="kind">${Object.entries(KINDS).map(([k,[n]])=>`<option value="${k}" ${k===kind?'selected':''}>${n}</option>`).join('')}</select></label><p>Rules-based template · version ${l.version} · <span class="tag ${l.status==='Needs attorney review'?'wait':'ok'}">${l.status}</span></p><label>Letter text<textarea id="ltext">${esc(l.text)}</textarea></label>
<p><button id="lsave">Save new version</button> <button id="lapprove" ${l.status==='Needs attorney review'?'':'disabled'}>Approve (demo attorney)</button> <button id="llog" ${l.status==='Approved'?'':'disabled'}>Log</button> <button id="lcopy">Copy</button> <button id="ldl">Download .txt</button></p><small id="lmsg">Nothing is delivered from this demo.</small>`}

function will(){const w=draftWill;$('will').innerHTML=`<h2>Will reader</h2><p><small>Rules-based: pattern matching that only reads wording like the sample. Review every line.</small></p><label>Will text<textarea id="wtext">${esc(w?w.text:WILL)}</textarea></label><p><button id="wread">Read will</button></p>`+
(w?`<p><label>Executor <input id="wexec" value="${esc(w.executor?w.executor.name:'Not found')}"></label><br><small>${w.executor?'Source: '+esc(w.executor.quote):''}</small></p>`+
['gifts','shares'].map(k=>`<h3>${k==='gifts'?'Gifts ($)':'Shares (%)'}</h3>`+(w[k].length?w[k].map((x,i)=>`<p><input aria-label="${k} name" data-w="${k}.${i}.name" value="${esc(x.name)}"> <input type="number" aria-label="${k} amount" data-w="${k}.${i}.${k==='gifts'?'value':'pct'}" value="${k==='gifts'?x.value:x.pct}"><br><small>Source: ${esc(x.quote)}</small></p>`).join(''):'<p>Not found</p>')).join('')+'<button id="wok">Approve and save</button> <span id="wmsg" role="status"></span>':st.willApproved?'<p class="ok tag">Approved and saved</p>':'')}

const E=analyse;
function filings(){const r=E(st),done=id=>st.done[id]?'Complete':'Not filed';
$('filings').innerHTML=`<h2>Court filings</h2><p class="muted">A register only. Nothing is e-filed. Verify forms with counsel and the local court.</p><table><tr><th>Form</th><th>Purpose</th><th>Status</th><th>Owner</th><th>Date</th></tr>${[
['DE-111','Petition for probate','Letters issued','Attorney',st.letters],
['DE-121','Notice of the petition hearing','Not recorded','Attorney','Not recorded'],
['DE-140','Order for probate','Letters issued','Court','Not recorded'],
['DE-150','Letters','Issued','Court',st.letters],
['DE-157','Notice of administration to creditors','Mailed','Attorney',st.notice],
['DE-160','Inventory and appraisal',done('C'),'Attorney','Due '+r.deadlines.inventory]
].map(x=>`<tr>${x.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`}
function brief(){const r=E(st),b=r.blocker,d=distribute(st),next=b?`${b.name} (${b.lane})`:'No open action right now';
$('brief').innerHTML=`<h2>Case brief</h2><p class="muted">Rules-based, built from the saved data as of ${esc(st.asOf)}.</p><h3>For the attorney</h3><p>Next: ${esc(next)}${b?`, ${b.spare} day(s) to spare`:''}. Inventory due ${r.deadlines.inventory}. Creditor period ends ${r.deadlines.creditor}. Final petition due ${r.deadlines.petition}. Projected distribution ${r.distribution}. ${d.error?d.error:`Estimated net estate ${usd(d.net)}.`}</p><h3>For the family</h3><p>We are sorry for your loss. ${st.done.H?'The estate has been distributed.':`The next step is: ${esc(next)}. Our current estimate for distribution is ${r.distribution}. This date can change.`}</p>`}
const TABS=['board','sim','money','filings','letter','will','brief','audit'];
function tab(){const h=location.hash.slice(1),on=TABS.includes(h)?h:'board';TABS.forEach(id=>$(id).hidden=id!==on);document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}
addEventListener('hashchange',()=>{tab();scrollTo(0,0)});
function render(){board();simulator();money();filings();letter();will();brief();$('audit').innerHTML=`<h2>Audit list</h2><small>Browser demo: not tamper-proof.</small>${st.audit.length?`<table>${st.audit.slice(0,20).map(a=>`<tr><td>${esc(a.time)}</td><td>${esc(a.action)}</td></tr>`).join('')}</table>`:'<p>Nothing recorded yet.</p>'}`}

document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,l=st.mail[kind];
if(d.pick){sim={id:d.pick,days:0};render();location.hash='sim'}
else if(d.days){sim.days=+d.days;simulator()}
else if(d.done){st.done[d.done]=st.asOf;sim={id:'A',days:0};const n=analyse(st).rows.find(x=>!x.done&&x.id!=='D');if(st.done[sim.id]&&n)sim.id=n.id;commit('Completed task '+d.done)}
else if(d.reopen){const drop=id=>{delete st.done[id];analyse(st).rows.filter(x=>x.deps.includes(id)).forEach(x=>drop(x.id))};drop(d.reopen);commit('Reopened task '+d.reopen+' and tasks that depend on it')}
else if(t.id==='apply'){st.delays[sim.id]=(st.delays[sim.id]||0)+sim.days;const a=`Applied ${sim.days} day delay to task ${sim.id}`;sim.days=0;commit(a)}
else if(t.id==='discard'){sim.days=0;render()}
else if(t.id==='clear'){st.delays={};commit('Cleared saved delays')}
else if(t.id==='lsave'){st.mail[kind]={text:$('ltext').value,version:l.version+1,status:'Needs attorney review'};commit('Saved '+kind+' letter version '+st.mail[kind].version)}
else if(t.id==='lapprove'){if($('ltext').value!==l.text){$('lmsg').textContent='Save your edits first.';return}l.status='Approved';commit('Approved '+kind+' letter version '+l.version)}
else if(t.id==='llog'){l.status='Logged';commit('Logged '+kind+' letter version '+l.version)}
else if(t.id==='lcopy'){navigator.clipboard.writeText(l.text).then(()=>$('lmsg').textContent='Copied.',()=>$('lmsg').textContent='Copy failed. Select the text instead.')}
else if(t.id==='ldl'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([l.text]));a.download=kind+'-letter.txt';a.click()}
else if(t.id==='wread'){const text=$('wtext').value;draftWill={text,...readWill(text)};render()}
else if(t.id==='wok'){const w=draftWill,total=w.shares.reduce((n,s)=>n+s.pct,0);
 if(!w.executor||Math.abs(total-100)>1e-9||[...w.gifts,...w.shares].some(x=>!x.name.trim()||!((x.value??x.pct)>0))){$('wmsg').textContent='Manual legal review required: check executor, names, amounts and that shares total 100%.';return}
 st.gifts=w.gifts.map(({name,value})=>({name,value}));st.shares=w.shares.map(({name,pct})=>({name,pct}));st.willApproved=true;draftWill=null;commit('Approved will reading')}
else if(t.id==='reset'&&confirm('Reset all demo data?')){st=fresh();sim={id:'A',days:0};draftWill=null;save();render()}});

document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
if(t.id==='kind'){kind=t.value;render()}
else if(t.id==='simtask'){sim.id=t.value;render()}
else if(t.id==='simdays'){sim.days=Math.min(60,Math.max(0,Math.round(+t.value)||0));render()}
else if(t.id==='asof'&&t.value){st.asOf=t.value;commit('Changed as-of date to '+t.value)}
else if(d.asset!==undefined){const a=st.assets[d.asset],v=Math.max(0,+t.value||0),old=a.value;a.value=v;commit(`${a.name} value ${old} to ${v}`)}
else if(d.w){const[k,i,f]=d.w.split('.');draftWill[k][i][f]=f==='name'?t.value:+t.value}
else if(t.id==='wexec'&&draftWill.executor)draftWill.executor.name=t.value});
render();
document.addEventListener('input',e=>{if(e.target.id==='simdays'){sim.days=+e.target.value;simulator();$('simdays').focus()}});
tab();
connect();
