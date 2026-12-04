// V0.39: exact dead-code elimination, common-subexpression elimination, bounded offspring optimization.
let opt39State={version:1,attempts:0,accepted:0,removed:0,rejected:0,last:null};
function opt39Key(v){return JSON.stringify(v,(_,x)=>typeof x==='number'&&Object.is(x,-0)?'@negative-zero':x);}
function opt39MacroPlan(m){let nodes=[],map=[0,1],seen=new Map();for(let n of m.nodes){let q={...n,a:map[n.a],b:map[n.b]};if(q.op==='macro')q.m=opt39MacroPlan(q.m).program;let key=opt39Key(q),id=seen.get(key);if(id===undefined){id=nodes.length+2;nodes.push(q);seen.set(key,id);}map.push(id);}let root=map.at(-1),live=new Set();function visit(i){if(i<2||live.has(i))return;live.add(i);visit(nodes[i-2].a);visit(nodes[i-2].b);}visit(root);let ids=[...live].sort((a,b)=>a-b),remap=new Map([[0,0],[1,1]]);ids.forEach((v,i)=>remap.set(v,i+2));return {program:{nodes:ids.map(i=>({...nodes[i-2],a:remap.get(nodes[i-2].a),b:remap.get(nodes[i-2].b)}))}};}
function opt39MacroStored(m){let p=opt39MacroPlan(m).program;if(macroValid(p))return p;let q={nodes:m.nodes.map(n=>n.op==='macro'?{...n,m:opt39MacroStored(n.m)}:{...n})};return macroValid(q)?q:m;}
function opt39CompileMacro(m){let nodes=m.nodes,v=new Float64Array(nodes.length+2),steps=nodes.map(n=>n.op==='macro'?opt39CompileMacro(n.m):null);return(a,b)=>{v[0]=a;v[1]=b;for(let i=0;i<nodes.length;i++){let n=nodes[i];v[i+2]=steps[i]?steps[i](v[n.a],v[n.b]):macroScalar(n,v[n.a],v[n.b]);}return v[v.length-1];};}
function opt39DagPlan(p){let q={version:p.version,sources:p.sources.slice(),nodes:[],out:0},map=[],seen=new Map();let ref=x=>x<0?x:map[x];for(let n of p.nodes){let a=ref(n.a),b=ref(n.b);if(n.p[0]===-1){map.push(a);continue;}let nn={...n,a,b},key=opt39Key(nn),id=seen.get(key);if(id===undefined){id=q.nodes.length;q.nodes.push(nn);seen.set(key,id);}map.push(id);}q.out=ref(p.out);return dag37Compact(q);}
function opt39Walk(g,change=false){let cost=0;function macro(m){let c=macroMeasure(m)?.cost||0;cost+=c;return change?opt39MacroStored(m):m;}function wild(p){if(!p)return;for(let n of p.nodes)if(n.op==='macro')n.m=macro(n.m);}function rec(t){if(!t)return;if(t.kind==='leaf'){if(t.type==='wild')wild(t.data);}else{rec(t.a);rec(t.b);}}function walk(v){if(v.math38)v.math38.functions=v.math38.functions.map(macro);if(v.wild)wild(v.wild);if(v.region)for(let p of v.region.parts)wild(p.program);if(v.rec)rec(v.rec);if(v.hybrid)for(let p of v.hybrid.parts)walk(p);if(v.dag){cost+=v.dag.nodes.length+v.dag.sources.length;if(change){let d=opt39DagPlan(v.dag);if(dag37Valid(d))v.dag=d;}for(let s of v.dag.sources)walk(s.g);}}walk(g);return cost;}
function opt39Cost(g){return opt39Walk(clone(g),false);}
function opt39Compare(a,b){let f=compile(a),h=compile(b),u=new Uint8ClampedArray(4),v=new Uint8ClampedArray(4),r=rng(0x39fedc),n=0,max=0;function check(x,y){f(x,y,u,0);h(x,y,v,0);n++;for(let j=0;j<4;j++)max=Math.max(max,Math.abs(u[j]-v[j]));}for(let y=0;y<12;y++)for(let x=0;x<12;x++)check(2*(x+.5)/12-1,2*(y+.5)/12-1);for(let i=0;i<64;i++)check(2*r()-1,2*r()-1);return {n,max};}
function opt39Candidate(g,gen){let before=opt39Cost(g);if(before<2)return g;let h=clone(g);opt39Walk(h,true);let after=opt39Cost(h);if(after>=before)return g;opt39State.attempts++;let v=valid(h)?opt39Compare(g,h):{n:0,max:255};let pass=v.max===0&&v.n===208;opt39State.last={gen,type:getEngine(g).type,before,after,points:v.n,max:v.max,pass};if(!pass){opt39State.rejected++;opt39Refresh();return g;}opt39State.accepted++;opt39State.removed+=before-after;if(h.meta){h.meta.structural=[...(h.meta.structural||[]),'정확 연산 최적화 '+before+'→'+after];}opt39Refresh();return h;}
function opt39Batch(next,preserved,gen){if(gen%5!==0||$('opt39Enabled').value!=='1')return;for(let j=preserved;j<next.length;j++){let g=next[j];if(!g.math38&&!g.dag&&!g.hybrid&&!g.wild&&!g.region&&!g.rec)continue;let old=opt39State.attempts;next[j]=opt39Candidate(g,gen);if(opt39State.attempts!==old)break;}}
function opt39Snapshot(){return clone(opt39State);}
function opt39Restore(p){opt39State={version:1,attempts:0,accepted:0,removed:0,rejected:0,last:null};if(p?.version===1){for(let k of ['attempts','accepted','removed','rejected'])if(Number.isSafeInteger(p[k])&&p[k]>=0)opt39State[k]=p[k];let e=p.last;if(e&&ENGINE_TYPES.includes(e.type)&&['gen','before','after','points','max'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=0)&&typeof e.pass==='boolean')opt39State.last=clone(e);}opt39Refresh();}
function opt39Refresh(){let el=$('opt39Status');if(!el)return;let s=opt39State;el.textContent=`유전자 최적화 후보 ${s.attempts} · 채택 ${s.accepted} · 거부 ${s.rejected} · 제거된 구조 단위 ${s.removed}`;let e=s.last;$('opt39Last').textContent=e?`G${e.gen} · ${ENGINE_NAMES[e.type]} · 구조 단위 ${e.before} → ${e.after} · ${e.points} 좌표 최대 RGBA 차이 ${e.max} · ${e.pass?'채택':'원본 유지'}`:'검증된 구조 변경이 아직 없습니다.';}


// Mobile cooperative rendering: same ordered samples, bounded time checks; no save schema changes.
const RENDER_BUDGET_MS=8, RENDER_BUDGET_BLOCK=16;
async function renderBudgetGrid(f,out,size,cancel,report,m,clock=()=>performance.now(),yieldNow=pause){
  const total=size*size;
  let i=0,start=clock();
  const close=()=>{const elapsed=Math.max(0,clock()-start);m.activeMs+=elapsed;m.maxSliceMs=Math.max(m.maxSliceMs,elapsed);};
  while(i<total){
    if(cancel()){close();return false;}
    const end=Math.min(total,i+RENDER_BUDGET_BLOCK);
    for(;i<end;i++){
      const x=i%size,y=Math.floor(i/size);
      f(2*(x+.5)/size-1,2*(y+.5)/size-1,out,i*4);
      m.samples++;
    }
    if(i<total&&clock()-start>=RENDER_BUDGET_MS){
      close();m.yields++;report?.(i/total);await yieldNow();start=clock();
    }
  }
  close();return !cancel();
}
function renderBudgetNew(kind,g){
  return {kind,type:getEngine(g).type,samples:0,yields:0,activeMs:0,maxSliceMs:0,compileMs:0,postMs:0,complete:false};
}
const renderBudgetTotals=new Map();
let renderBudgetLast=null;
function renderBudgetSnapshot(){
  return {targetMs:RENDER_BUDGET_MS,block:RENDER_BUDGET_BLOCK,last:renderBudgetLast?{...renderBudgetLast}:null,totals:[...renderBudgetTotals.values()].map(x=>({...x}))};
}
function renderBudgetRefresh(){
  const anchor=$('opt39Last');if(!anchor)return;
  let el=$('renderBudgetStatus');
  if(!el){el=document.createElement('p');el.id='renderBudgetStatus';el.className='muted';anchor.after(el);}
  const s=renderBudgetLast;
  if(!s)return;
  const all=[...renderBudgetTotals.values()];
  el.textContent=`렌더 연산 계측(세션) · ${s.kind} / ${s.type} · ${s.samples.toLocaleString()} 표본 · 실행 구간 ${s.activeMs.toFixed(1)}ms · 최장 ${s.maxSliceMs.toFixed(1)}ms · 준비 ${s.compileMs.toFixed(1)}ms · 후처리 ${s.postMs.toFixed(1)}ms · 양보 ${s.yields}회 · ${s.complete?'완료':'중단'} · 누적 ${all.reduce((n,v)=>n+v.samples,0).toLocaleString()} 표본. 목표 ${RENDER_BUDGET_MS}ms (강제 상한 아님; 준비·후처리 별도).`;
}
function renderBudgetRecord(m){
  const key=m.kind+':'+m.type;
  let a=renderBudgetTotals.get(key);
  if(!a){a={kind:m.kind,type:m.type,jobs:0,canceled:0,samples:0,yields:0,activeMs:0,maxSliceMs:0,compileMs:0,postMs:0};renderBudgetTotals.set(key,a);}
  a.jobs++;if(!m.complete)a.canceled++;
  for(const k of ['samples','yields','activeMs','compileMs','postMs'])a[k]+=m[k];
  a.maxSliceMs=Math.max(a.maxSliceMs,m.maxSliceMs);
  renderBudgetLast={...m};renderBudgetRefresh();
}
async function renderBudgetPaint(g,canvas,size,cancel,report){
  const m=renderBudgetNew('preview',g);
  try{
    let t=performance.now(),f=compile(g);m.compileMs=performance.now()-t;
    const ctx=canvas.getContext('2d');canvas.width=size;canvas.height=size;
    const data=ctx.createImageData(size,size);
    if(!await renderBudgetGrid(f,data.data,size,cancel,report,m)||cancel())return false;
    t=performance.now();ctx.putImageData(data,0,0);m.postMs=performance.now()-t;
    m.complete=true;report?.(1);return true;
  }finally{renderBudgetRecord(m);}
}
async function renderBudgetAnalyze(g,job){
  if(analysisCache.has(g))return analysisCache.get(g);
  const m=renderBudgetNew('analysis',g);
  try{
    const n=ANALYSIS_N,data=new Uint8ClampedArray(n*n*4);
    let t=performance.now(),f=compile(g);m.compileMs=performance.now()-t;
    if(!await renderBudgetGrid(f,data,n,()=>job!==analysisJob,null,m)||job!==analysisJob)return null;
    t=performance.now();
    const result=patternFeatures(data,n);result.descriptor=descriptor(result,data,n);result.repPixels=repSample(data,n);result.visual=visFingerprint(data,n);result.multi=multiSignals(data,n);
    m.postMs=performance.now()-t;
    analysisCache.set(g,result);m.complete=true;return result;
  }finally{renderBudgetRecord(m);}
}
paint=renderBudgetPaint;
analyzeGenome=renderBudgetAnalyze;
