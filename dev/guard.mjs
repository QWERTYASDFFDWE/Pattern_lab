import {readFileSync,readdirSync} from 'node:fs';
import {validateEvolutionState} from './evolution-policy.mjs';
import {validateProblems} from './problem-triage.mjs';
import {execFileSync} from 'node:child_process';
import {validateQueue,checkScope} from './queue-lib.mjs';
const tasks=JSON.parse(readFileSync(new URL('./tasks.json',import.meta.url),'utf8'));validateQueue(tasks);
validateEvolutionState(JSON.parse(readFileSync(new URL('./evolution.json',import.meta.url),'utf8')),tasks,readdirSync(new URL('./done/',import.meta.url)).filter(x=>x.endsWith('.json')).map(x=>x.slice(0,-5)));
validateProblems(JSON.parse(readFileSync(new URL('./problems.json',import.meta.url),'utf8')));
const branch=process.argv[2]||process.env.GITHUB_REF_NAME||'';
if(!branch.startsWith('task/')){console.log('Integration branch: queue schema OK');process.exit(0);}
const id=branch.slice(5),task=tasks.find(t=>t.id===id);if(!task)throw Error('Unknown task branch');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const base=git('merge-base','origin/main','HEAD');
const paths=git('diff','--name-only',base,'HEAD').split('\n').filter(Boolean);
checkScope(task,paths);
const record=JSON.parse(readFileSync('dev/results/'+id+'.json','utf8'));
if(record.id!==id||typeof record.summary!=='string'||!record.summary.trim()||!Array.isArray(record.tests)||!record.tests.length||typeof record.base!=='string'||! /^[a-f0-9]{40}$/.test(record.base))throw Error('Invalid result record');
if(record.base!==base)throw Error('Task base mismatch; reconcile before integration');
console.log('Scope OK:',id,paths);
