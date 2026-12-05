import {plan} from './queue-lib.mjs';
const SHA=/^[a-f0-9]{40}$/;
const ID=/^[a-z0-9][a-z0-9-]{0,79}$/;
const isText=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
const integer=x=>Number.isInteger(x)&&x>=1&&x<=4;
const kinds=['risk','evidence-gap','hypothesis','confirmed'];
const domains=['app','research','development'];
// Ordinal triage, not measured probability or actual benefit. High uncertainty
// warrants investigation; it must not be silently converted into a defect.
export function validateProblems(p){
 if(!p||p.version!==1||p.stage!==1||!Array.isArray(p.entries)||p.entries.length>128)throw Error('invalid problem register');
 const seen=new Set();
 for(const x of p.entries){
  if(!x||typeof x.id!=='string'||!ID.test(x.id)||seen.has(x.id)||!domains.includes(x.domain)||!kinds.includes(x.kind)||!isText(x.title,180)||!isText(x.next,1000)||
    !['impact','reach','urgency','confidence','effort'].every(k=>integer(x[k]))||
    !Array.isArray(x.evidence)||x.evidence.length<1||x.evidence.length>8||
    x.evidence.some(e=>!e||!isText(e.ref,250)||typeof e.sha!=='string'||!SHA.test(e.sha)||!isText(e.note,1000)))throw Error('invalid problem entry');
  seen.add(x.id);
 }
 return true;
}
function latest(runs,branch,sha,name='Pattern Lab verification'){
 return runs.filter(r=>r.name===name&&r.head_branch===branch&&r.head_sha===sha).sort((a,b)=>b.id-a.id||(b.run_attempt||1)-(a.run_attempt||1))[0];
}
export function discoverProblems(tasks,base,refs,done,runs,register){
 validateProblems(register);
 if(!SHA.test(base)||refs.main!==base)throw Error('main snapshot mismatch');
 const rows=plan(tasks,Object.keys(refs),done);
 const result=register.entries.map(x=>({...x,source:'register',tier:1,score:3*x.impact+2*x.reach+2*x.urgency+x.confidence-x.effort}));
 const add=(id,title,kind,tier,ref,sha,note,next,extra={})=>result.push({id,title,kind,domain:'development',source:'live',tier,score:null,evidence:[{ref,sha,note}],next,...extra});
 const release='release/'+base;
 if(refs[release]){
  const sha=refs[release],run=latest(runs,release,sha);
  if(sha===base)add('live-release-reservation','Release branch reserved','risk',0,release,sha,'No candidate commit yet; owner may still be working.','Inspect lock owner/handoff; do not steal.');
  else if(run?.status==='completed'&&run.conclusion==='failure')add('live-release-failure','Current release verification failed','confirmed',0,'actions/runs/'+run.id,sha,'Exact release SHA failed verification.','Inspect logs and repair through owner or authorized handoff.');
  else if(!run||run.status!=='completed')add('live-release-wait','Release verification not complete','risk',0,release,sha,'No completed exact-head verification observed.','Recheck exact CI before promotion.');
 }
 const mainRun=latest(runs,'main',base);
 if(mainRun?.status==='completed'&&mainRun.conclusion==='failure')add('live-main-failure','Current main verification failed','confirmed',0,'actions/runs/'+mainRun.id,base,'Exact main SHA failed verification.','Investigate regression; never bypass required checks.');
 const ready=rows.some(t=>t.status==='available'||(t.status==='claimed'&&t.depends.every(d=>done.includes(d))&&latest(runs,t.branch,refs[t.branch])?.conclusion==='success'&&latest(runs,t.branch,refs[t.branch])?.status==='completed'&&refs[t.branch]!==base));
 for(const t of rows.filter(t=>t.status==='claimed')){
  const sha=refs[t.branch],run=latest(runs,t.branch,sha);
  // Initial empty claims can fail scope guard. Do not infer a broken implementation.
  if(sha===base)add('live-'+t.id,'Task reserved: '+t.id,'risk',ready?2:0,t.branch,sha,'Branch still equals observed main; no separate task commit observed.','Check whether owner is working or has handed off; do not steal.',{runId:run?.id??null});
  else if(run?.status==='completed'&&run.conclusion==='failure')add('live-'+t.id,'Task verification failed: '+t.id,'confirmed',ready?1:0,'actions/runs/'+run.id,sha,'Exact task head failed CI; inspect log to determine cause, including empty-claim guard.','Owner diagnoses failure; other agents may work only on independent scope.');
  else if(!run||run.status!=='completed')add('live-'+t.id,'Task verification unresolved: '+t.id,'risk',2,t.branch,sha,'Exact-head verification not completed.','Check latest CI; do not treat missing result as failure.');
 }
 if(!ready&&!rows.every(t=>t.status==='done')&&!refs[release]&&!rows.some(t=>t.status==='claimed'))add('live-queue-blocked','No available work','risk',0,'dev/tasks.json',base,'Incomplete queue has no available or claimed task.','Inspect dependencies and missing receipts.');
 return result.sort((a,b)=>a.tier-b.tier||(b.score??0)-(a.score??0)||a.id.localeCompare(b.id));
}
