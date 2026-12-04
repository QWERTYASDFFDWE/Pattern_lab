import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {plan} from './queue-lib.mjs';
const repo=process.env.PATTERN_REPO||'QWERTYASDFFDWE/Pattern_lab';
const gh=(args,input)=>execFileSync('gh',args,{encoding:'utf8',input,stdio:['pipe','pipe','pipe']}).trim();
const get=p=>JSON.parse(gh(['api',p]));
const tasks=JSON.parse(readFileSync(new URL('./tasks.json',import.meta.url),'utf8'));
const base=get('repos/'+repo+'/branches/main').commit;
const branches=gh(['api','--paginate','repos/'+repo+'/branches?per_page=100','--jq','.[].name']).split('\n').filter(Boolean);
const tree=get('repos/'+repo+'/git/trees/'+base.commit.tree.sha+'?recursive=1');
if(tree.truncated)throw Error('Incomplete Git tree');
const done=tree.tree.filter(x=>/^dev\/done\/[^/]+\.json$/.test(x.path)).map(x=>x.path.split('/').at(-1).slice(0,-5));
const rows=plan(tasks,branches,done);
if(process.argv[2]==='claim'){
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
}else console.log(JSON.stringify({base:base.sha,tasks:rows},null,2));
