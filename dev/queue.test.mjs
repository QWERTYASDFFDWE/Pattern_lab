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

import {validateEvolutionState} from './evolution-policy.mjs';
const eco=(reviewed=[],phase='idle',round=0)=>({version:1,round,phase,reviewEvery:4,reviewed});
test('ecosystem starts a review when backlog is exhausted and resumes exact phase',()=>{
  const all=tasks.map(t=>t.id);
  const start=nextG(tasks,A,{main:A},all,[],eco(all));
  assert.deepEqual([start.action,start.stage,start.round,start.reason],['evolution-review','observe',1,'queue-exhausted']);
  const resume=nextG(tasks,A,{main:A},all,[],eco(all,'critique',1));
  assert.deepEqual([resume.action,resume.stage,resume.round],['evolution-review','critique',1]);
});
test('periodic review yields to active claims, integration and release locks',()=>{
  const done=tasks.slice(0,4).map(t=>t.id),branch='task/v044-discovery-prediction';
  assert.equal(nextG(tasks,A,{main:A},done,[],eco()).action,'evolution-review');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},done,[],eco()).action,'no-ready-work');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},done,[ok(branch,B)],eco()).action,'inspect-and-integrate-tasks');
  assert.equal(nextG(tasks,A,{main:A,['release/'+A]:B},done,[ok('release/'+A,B)],eco()).action,'inspect-and-promote-release');
  assert.equal(nextG(tasks,A,{main:A,[branch]:B},done,[],eco([],'design',1)).action,'review-blocked-by-claims');
});
test('review state rejects nonexistent receipts, bad stages and unbounded cadence',()=>{
  assert.throws(()=>validateEvolutionState(eco([tasks[0].id]),tasks,[]),/invalid evolution state/);
  assert.throws(()=>validateEvolutionState(eco([],'design',0),tasks,[]),/invalid evolution state/);
  assert.throws(()=>validateEvolutionState({...eco(),reviewEvery:999},tasks,[]),/invalid evolution state/);
});
test('new reviewed backlog resumes development rather than reviewing forever',()=>{
  const all=tasks.map(t=>t.id),extra={id:'future-test',priority:100,depends:[tasks.at(-1).id],scope:['tests/future-test.py'],target:'support'};
  assert.equal(nextG([...tasks,extra],A,{main:A},all,[],eco(all,'idle',1)).id,'future-test');
});

import {validateProblems,discoverProblems} from './problem-triage.mjs';
const reg=JSON.parse(readFileSync(new URL('./problems.json',import.meta.url),'utf8'));
test('UPSA register validated and deterministic triage',()=>{
 assert.equal(validateProblems(reg),true);
 const result=discoverProblems(tasks,A,{main:A},[],[],reg);
 assert.deepEqual(result,discoverProblems(tasks,A,{main:A},[],[],JSON.parse(JSON.stringify(reg))));
 assert.equal(result.find(x=>x.source==='register').id,'infra-claim-recovery');
 assert.equal(result.find(x=>x.id==='research-long-run-evidence').kind,'evidence-gap');
});
test('UPSA detects exact main regression ahead of ranked hypotheses',()=>{
 const rows=discoverProblems(tasks,A,{main:A},[],[{...ok('main',A),conclusion:'failure'},ok('main',B)],reg);
 assert.equal(rows[0].id,'live-main-failure');
 assert.equal(rows[0].kind,'confirmed');
});
test('UPSA reservation is not diagnosed as failed code or stale ownership',()=>{
 const done=tasks.slice(0,-1).map(t=>t.id),branch='task/'+tasks.at(-1).id;
 const rows=discoverProblems(tasks,A,{main:A,[branch]:A},done,[{...ok(branch,A),conclusion:'failure'}],reg);
 assert.equal(rows[0].kind,'risk');assert.match(rows[0].title,/reserved/);
 assert.match(rows[0].next,/do not steal/);
});
test('UPSA exact candidate failure and pending release are distinguished',()=>{
 const branch='release/'+A,refs={main:A,[branch]:B};
 assert.equal(discoverProblems(tasks,A,refs,[],[ok(branch,C)],reg)[0].id,'live-release-wait');
 assert.equal(discoverProblems(tasks,A,refs,[],[{...ok(branch,B),conclusion:'failure'}],reg)[0].id,'live-release-failure');
});
test('UPSA rejects invalid scores, duplicate IDs and malformed evidence references',()=>{
 const bad=edit=>{const c=JSON.parse(JSON.stringify(reg));edit(c);return c};
 assert.throws(()=>validateProblems(bad(c=>c.entries[0].impact=5)),/invalid problem/);
 assert.throws(()=>validateProblems(bad(c=>c.entries.push(c.entries[0]))),/invalid problem/);
 assert.throws(()=>validateProblems(bad(c=>c.entries[0].evidence=[])),/invalid problem/);
 assert.throws(()=>validateProblems(bad(c=>c.entries[0].evidence[0].sha='main')),/invalid problem/);
});
