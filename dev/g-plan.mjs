import {plan} from './queue-lib.mjs';
import {evolutionDecision} from './evolution-policy.mjs';

// Read-only decision engine. A decision is not authorization to write a ref.
// The acting agent must still inspect exact diffs, receipts and current refs.
export function nextG(tasks,base,refs,done,runs,evolution=null){
  if(!/^[a-f0-9]{40}$/.test(base)||refs.main!==base)throw Error('main snapshot mismatch');
  const rows=plan(tasks,Object.keys(refs),done);
  const D=new Set(done),release='release/'+base;
  const verification=(branch,sha)=>{
    const r=runs.filter(r=>r.name==='Pattern Lab verification'&&r.head_branch===branch&&r.head_sha===sha)
      .sort((a,b)=>b.id-a.id||(b.run_attempt||1)-(a.run_attempt||1))[0];
    return !r?'missing':r.status!=='completed'?'pending':r.conclusion==='success'?'passed':'failed';
  };
  // Existing release always takes priority, even if independent work is available.
  if(refs[release]){
    const sha=refs[release];
    if(sha===base)return {action:'release-locked',branch:release,sha};
    const status=verification(release,sha);
    return {action:status==='passed'?'inspect-and-promote-release':status==='failed'?'release-failed':'release-verification-pending',branch:release,sha,verification:status};
  }
  const ready=rows.filter(t=>t.status==='claimed'&&t.depends.every(d=>D.has(d))&&refs[t.branch]!==base&&verification(t.branch,refs[t.branch])==='passed');
  if(ready.length)return {action:'inspect-and-integrate-tasks',tasks:ready.map(t=>({id:t.id,branch:t.branch,sha:refs[t.branch]}))};
  const review=evolution?evolutionDecision(evolution,tasks,rows,done):null;
  if(review)return review;
  const next=rows.find(t=>t.status==='available');
  if(next)return {action:'claim-and-develop',id:next.id,branch:next.branch,base};
  const pending=rows.filter(t=>t.status==='claimed').map(t=>({id:t.id,branch:t.branch,sha:refs[t.branch],verification:verification(t.branch,refs[t.branch])}));
  return {action:rows.every(t=>t.status==='done')?'queue-complete':'no-ready-work',pending};
}
