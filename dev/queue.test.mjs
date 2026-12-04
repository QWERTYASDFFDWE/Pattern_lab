import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateQueue,plan,checkScope} from './queue-lib.mjs';
const tasks=JSON.parse(readFileSync(new URL('./tasks.json',import.meta.url),'utf8'));
test('queue valid and four independent tasks initially available',()=>{assert.equal(validateQueue(tasks),true);assert.equal(plan(tasks,[],[]).filter(x=>x.status==='available').length,4);});
test('claim prevents duplicate assignment and dependencies wait for receipt',()=>{const rows=plan(tasks,['task/v043-failure-memory'],[]);assert.equal(rows[0].status,'claimed');assert.equal(rows.find(x=>x.id==='v044-discovery-prediction').status,'blocked');assert.equal(plan(tasks,[],['v043-failure-memory']).find(x=>x.id==='v044-discovery-prediction').status,'available');});
test('overlap without dependency rejected',()=>assert.throws(()=>validateQueue([...tasks,{...tasks[0],id:'collision'}]),/overlapping/));
test('cycle rejected',()=>assert.throws(()=>validateQueue([{...tasks[0],depends:[tasks[0].id]}]),/cycle/));
test('scope rejects generated index and unrelated files',()=>{const t=tasks[0];assert.throws(()=>checkScope(t,['index.html','dev/results/'+t.id+'.json']),/out of task scope/);assert.throws(()=>checkScope(t,['src/strategy.js']),/result record required/);assert.equal(checkScope(t,['src/strategy.js','dev/results/'+t.id+'.json']),true);});

import {nextG} from './g-plan.mjs';
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40);
const ok=(branch,sha)=>({id:1,name:'Pattern Lab verification',head_branch:branch,head_sha:sha,status:'completed',conclusion:'success'});

test('G integrates a verified exact task before claiming independent work',()=>{
  const refs={main:A,'task/v043-failure-memory':B};
  assert.equal(nextG(tasks,A,refs,[],[ok('task/v043-failure-memory',B)]).action,'inspect-and-integrate-tasks');
  assert.equal(nextG(tasks,A,refs,[],[ok('task/v043-failure-memory',C)]).action,'claim-and-develop');
});
test('G promotes only exact verified release and never steals a lock',()=>{
  const branch='release/'+A;
  assert.equal(nextG(tasks,A,{main:A,[branch]:A},[],[ok(branch,A)]).action,'release-locked');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},[],[ok(branch,C)]).action,'release-verification-pending');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},[],[ok(branch,B)]).action,'inspect-and-promote-release');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},[],[{...ok(branch,B),conclusion:'failure'}]).action,'release-failed');
});
test('G ignores unrelated workflow and old successful run when latest fails',()=>{
  const branch='task/v043-failure-memory',refs={main:A,[branch]:B};
  assert.equal(nextG(tasks,A,refs,[],[{...ok(branch,B),name:'pages build and deployment'}]).action,'claim-and-develop');
  assert.equal(nextG(tasks,A,refs,[],[ok(branch,B),{...ok(branch,B),id:2,conclusion:'failure'}]).action,'claim-and-develop');
});
test('G resumes next dependency only after main receipt',()=>{
  const done=tasks.filter(t=>t.id!=='v047-coevolution').map(t=>t.id);
  assert.equal(nextG(tasks,A,{main:A},done,[]).id,'v047-coevolution');
  assert.equal(nextG(tasks,A,{main:A},tasks.map(t=>t.id),[]).action,'queue-complete');
  assert.throws(()=>nextG(tasks,A,{main:B},done,[]),/snapshot mismatch/);
});
