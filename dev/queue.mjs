import {execFileSync} from 'node:child_process';
import {plan} from './queue-lib.mjs';
import {nextG} from './g-plan.mjs';
import {discoverProblems} from './problem-triage.mjs';
const repo=process.env.PATTERN_REPO||'QWERTYASDFFDWE/Pattern_lab';
const gh=(args,input)=>execFileSync('gh',args,{encoding:'utf8',input,stdio:['pipe','pipe','pipe']}).trim();
const get=p=>JSON.parse(gh(['api',p]));
const base=get('repos/'+repo+'/branches/main').commit;
const readMain=path=>JSON.parse(Buffer.from(get('repos/'+repo+'/contents/'+path+'?ref='+base.sha).content,'base64').toString('utf8'));
const tasks=readMain('dev/tasks.json'),evolution=readMain('dev/evolution.json'),problems=readMain('dev/problems.json');
const branchRows=gh(['api','--paginate','repos/'+repo+'/branches?per_page=100','--jq','.[] | [.name,.commit.sha] | @tsv']).split('\n').filter(Boolean).map(s=>s.split('\t'));
const refs=Object.fromEntries(branchRows),branches=Object.keys(refs);
const tree=get('repos/'+repo+'/git/trees/'+base.commit.tree.sha+'?recursive=1');
if(tree.truncated)throw Error('Incomplete Git tree');
const done=tree.tree.filter(x=>/^dev\/done\/[^/]+\.json$/.test(x.path)).map(x=>x.path.split('/').at(-1).slice(0,-5));
const rows=plan(tasks,branches,done);
const active=['main','release/'+base.sha,...rows.filter(t=>t.status==='claimed').map(t=>t.branch)].filter(b=>refs[b]);
const runs=active.flatMap(b=>get('repos/'+repo+'/actions/runs?branch='+encodeURIComponent(b)+'&head_sha='+refs[b]+'&per_page=100').workflow_runs);
const decision=nextG(tasks,base.sha,refs,done,runs,evolution);
const diagnosis=discoverProblems(tasks,base.sha,refs,done,runs,problems);
if(process.argv[2]==='claim'){
  if(decision.action!=='claim-and-develop'){console.log(JSON.stringify(decision,null,2));process.exit(0);}
  for(const t of rows.filter(t=>t.status==='available')){
    try{
      const result=JSON.parse(gh(['api','--method','POST','repos/'+repo+'/git/refs','--input','-'],JSON.stringify({ref:'refs/heads/'+t.branch,sha:base.sha})));
      console.log(JSON.stringify({task:t,base:base.sha,ref:result.ref},null,2));process.exit(0);
    }catch(e){
      // Only a verified concurrent winner is skipped. Other errors stop.
      try{get('repos/'+repo+'/git/ref/heads/'+t.branch);}catch{throw e;}
    }
  }
  console.log('No available task'); 
}else console.log(JSON.stringify({base:base.sha,next:decision,problems:diagnosis,tasks:rows},null,2));
