export function validateQueue(tasks){
  if(!Array.isArray(tasks)||!tasks.length)throw Error("empty queue");
  const by=new Map();
  for(const t of tasks){if(!/^[a-z0-9][a-z0-9-]*$/.test(t.id)||by.has(t.id)||!Number.isFinite(t.priority)||!Array.isArray(t.depends)||!Array.isArray(t.scope)||!t.scope.length||new Set(t.scope).size!==t.scope.length||t.scope.some(p=>! /^(src|tests)\/[a-zA-Z0-9._-]+$/.test(p)))throw Error("invalid task "+t.id);by.set(t.id,t);}
  function deps(id,trail=[]){if(trail.includes(id))throw Error("dependency cycle "+id);const t=by.get(id);if(!t)throw Error("unknown task "+id);return new Set(t.depends.flatMap(d=>[d,...deps(d,[...trail,id])]));}
  for(const a of tasks){const ad=deps(a.id);for(const b of tasks){if(a===b)continue;if(a.scope.some(p=>b.scope.includes(p))&&!ad.has(b.id)&&!deps(b.id).has(a.id))throw Error("overlapping concurrent tasks "+a.id+" "+b.id);}}
  return true;
}
export function plan(tasks,branches,done){
  validateQueue(tasks);
  const B=new Set(branches),D=new Set(done);
  return [...tasks].sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id)).map(t=>({...t,branch:"task/"+t.id,status:D.has(t.id)?"done":B.has("task/"+t.id)?"claimed":t.depends.every(d=>D.has(d))?"available":"blocked"}));
}
export function checkScope(t,paths){
  const allowed=new Set([...t.scope,"dev/results/"+t.id+".json"]);
  const invalid=paths.filter(p=>!allowed.has(p));
  if(invalid.length)throw Error("out of task scope: "+invalid.join(", "));
  if(!paths.includes("dev/results/"+t.id+".json"))throw Error("result record required");
  if(!paths.some(p=>t.scope.includes(p)))throw Error("no substantive task change");
  return true;
}
