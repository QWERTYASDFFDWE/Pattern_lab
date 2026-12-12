// V0.34: independent RGB multiscale signals, Pareto-based selection, held-out resolution audit.
const MULTI_AXES=['structure','scale','local','novelty','legacy'];
const MULTI_LABEL={structure:'공간 구조',scale:'다중 규모',local:'국소 구조 차이',novelty:'시각 새로움',legacy:'기존 품질'};
let multiState=multiEmpty();
function multiEmpty(){return {version:1,evaluated:0,rounds:0,sums:Object.fromEntries(MULTI_AXES.map(k=>[k,0])),last:null,audits:[],coe47:coe47Empty(),comparison:{version:1,rows:[]}};}
function multiSignals(data,n){
 let levels=[1,2,4,8].map(s=>{let m=n/s,a=new Float32Array(m*m*3);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let k=(y*n+x)*4,j=(Math.floor(y/s)*m+Math.floor(x/s))*3;for(let c=0;c<3;c++)a[j+c]+=data[k+c]/(255*s*s);}return {m,a};});
 let energy=[],zones=new Float64Array(16),zCount=new Uint32Array(16);let mean=[0,0,0],sq=0;
 for(let {m,a} of levels){let sum=0,count=0;for(let y=0;y<m;y++)for(let x=0;x<m;x++){let j=(y*m+x)*3;if(m===n)for(let c=0;c<3;c++){mean[c]+=a[j+c];sq+=a[j+c]**2;}for(let d of [1,m]){if(d===1?x+1>=m:y+1>=m)continue;let k=j+3*d,v=0;for(let c=0;c<3;c++)v+=Math.abs(a[j+c]-a[k+c])/3;sum+=v;count++;if(m===n){let z=Math.floor(y*4/m)*4+Math.floor(x*4/m);zones[z]+=v;zCount[z]++;}}}energy.push(sum/Math.max(1,count));}
 let contrast=Math.sqrt(Math.max(0,sq/(n*n*3)-mean.reduce((s,v)=>s+(v/(n*n))**2/3,0))),signal=clamp01(contrast*4),e=energy.map((v,i)=>v/Math.sqrt(2**i)),total=e.reduce((s,v)=>s+v,0),entropy=total>1e-9?-e.reduce((s,v)=>{let p=v/total;return s+(p>0?p*Math.log2(p):0);},0)/2:0;
 // Mean pooling suppresses isolated high-frequency noise. Local variation is independent of global entropy.
 let persistence=clamp01((energy[2]+energy[3])/(2*energy[0]+.015)),z=Array.from(zones,(v,i)=>v/Math.max(1,zCount[i])),zm=z.reduce((s,v)=>s+v,0)/16,zsd=Math.sqrt(z.reduce((s,v)=>s+(v-zm)**2,0)/16);
 return {structure:100*signal*clamp01((energy[2]+energy[3])*2.7)*(.4+.6*persistence),scale:100*signal*entropy*clamp01(total*3.5),local:100*signal*clamp01(zsd*7),energy:energy.map(v=>+v.toFixed(6)),contrast};
}
function multiPareto(rows){let remaining=rows.slice(),front=0;let dominates=(a,b)=>MULTI_AXES.every(k=>a[k]>=b[k]-1e-9)&&MULTI_AXES.some(k=>a[k]>b[k]+1e-9);while(remaining.length){let layer=remaining.filter(a=>!remaining.some(b=>b!==a&&dominates(b,a)));for(let a of layer)a.front=front;let set=new Set(layer);remaining=remaining.filter(a=>!set.has(a));front++;}return rows;}
// V0.47. Only the 12% balanced term adapts. Audits never enter this loop.
function coe47Empty(){
  return {version:1,weights:MULTI_AXES.map(()=>.2),rounds:0,changed:0};
}
function coe47Restore(x){
  if(x?.version!==1||!Number.isSafeInteger(x.rounds)||x.rounds<0||
     !Number.isSafeInteger(x.changed)||x.changed<0||x.changed>x.rounds||
     !Array.isArray(x.weights)||x.weights.length!==5||
     !x.weights.every(w=>Number.isFinite(w)&&w>=.04-1e-12&&w<=.36+1e-12)||
     Math.abs(x.weights.reduce((a,b)=>a+b,0)-1)>1e-10)return coe47Empty();
  return {version:1,weights:x.weights.slice(),rounds:x.rounds,changed:x.changed};
}
function coe47Update(state,means,changed){
  const values=MULTI_AXES.map(k=>means[k]);
  if(!values.every(v=>Number.isFinite(v)&&v>=0&&v<=100+1e-8)||state.rounds>=Number.MAX_SAFE_INTEGER)return;
  const center=values.reduce((a,b)=>a+b,0)/5;
  // Each target is in [.04,.36], targets sum to 1. Smooth over completed populations.
  state.weights=values.map((v,i)=>.9*state.weights[i]+.1*(.2+.002*(center-v)));
  state.rounds++;
  if(changed)state.changed++;
}
function multiRank(ranked,entries){
  if($('multiEnabled').value!=='1'||!ranked.length)return;
  const adaptive=$('coe47Enabled').value==='1',weights=multiState.coe47.weights;
  const axis=MULTI_AXES[generation%MULTI_AXES.length],rows=ranked.map(a=>{
    let e=entries[a.i],m=e.multi||{structure:0,scale:0,local:0},distance=visClosest(e.visual);
    for(let j=0;j<entries.length;j++)if(j!==a.i)distance=Math.min(distance,visDist(e.visual,entries[j].visual));
    return {i:a.i,structure:m.structure,scale:m.scale,local:m.local,novelty:100*clamp01(distance/.25),legacy:a.baseQ};
  });
  multiPareto(rows);
  const maxFront=Math.max(1,...rows.map(x=>x.front));
  let best=null;
  for(let i=0;i<ranked.length;i++){
    const a=ranked[i],m=rows[i],balance=MULTI_AXES.reduce((s,k)=>s+m[k],0)/5;
    const fixed=.72*a.score+.12*balance+.10*m[axis]+.06*(100*(1-m.front/maxFront));
    a.multi={...m,axis,fixed,adaptive};
    if(!best||fixed>best.multi.fixed||(fixed===best.multi.fixed&&a.i<best.i))best=a;
    // Centered correction keeps uniform weights bit-identical to the fixed score.
    a.score=adaptive?fixed+.12*MULTI_AXES.reduce((s,k,j)=>s+(weights[j]-.2)*m[k],0):fixed;
  }
  ranked.sort((a,b)=>b.score-a.score||a.i-b.i);
  ranked[0].multi.fixedWinner=best.i;
}
async function multiRender(g,n,job=null){let data=new Uint8ClampedArray(n*n*4),f=compile(g),last=performance.now();for(let y=0;y<n;y++){if(job!==null&&(job!==analysisJob||autoCancel))return null;for(let x=0;x<n;x++)f(2*(x+.5)/n-1,2*(y+.5)/n-1,data,(y*n+x)*4);if(performance.now()-last>16){await pause();last=performance.now();}}return {signals:multiSignals(data,n),visual:visFingerprint(data,n)};}
function multiAgreement(a,b){let d=0;for(let i=0;i<192;i++)d+=Math.abs(a[i]-b[i]);return 100*(1-d/(192*255));}
async function multiAudit(pop,entries,ranked,job){if($('multiAudit').value!=='1'||generation%25!==0||!ranked.length)return null;let a=ranked[0],g=pop[a.i],t=getEngine(g).type,r=rng((evoSeed^generation^0x3490c2)>>>0),fresh=univFresh(t,r,generation),start=performance.now();let A=await multiRender(g,96,job);if(!A)return null;let B=await multiRender(fresh,96,job);if(!B)return null;let fields=x=>Object.fromEntries(['structure','scale','local'].map(k=>[k,x.signals[k]]));return {generation,type:t,selected:fields(A),fresh:fields(B),agreement:multiAgreement(entries[a.i].visual,A.visual),distance:visDist(A.visual,B.visual),ms:performance.now()-start};}
function multiCommit(ranked,audit,comparison=null){if(comparison)comp46Commit(multiState.comparison,comparison);let rows=ranked.filter(a=>a.multi).map(a=>a.multi);if(rows.length){let means={};for(let k of MULTI_AXES){let sum=rows.reduce((s,a)=>s+a[k],0);multiState.sums[k]+=sum;means[k]=sum/rows.length;}if(rows[0].adaptive)coe47Update(multiState.coe47,means,rows[0].fixedWinner!==rows[0].i);multiState.evaluated+=rows.length;multiState.rounds++;multiState.last={generation,axis:rows[0].axis,front:rows.filter(a=>a.front===0).length,means};}if(audit){multiState.audits.push(audit);if(multiState.audits.length>120)multiState.audits.shift();}multiRefresh();}
function multiSnapshot(){return clone(multiState);}
function multiRestore(p){multiState=multiEmpty();let validNum=x=>Number.isFinite(x)&&x>=0,validScores=x=>x&&['structure','scale','local'].every(k=>validNum(x[k])&&x[k]<=100);if(p?.version===1&&Number.isSafeInteger(p.evaluated)&&p.evaluated>=0&&Number.isSafeInteger(p.rounds)&&p.rounds>=0&&MULTI_AXES.every(k=>validNum(p.sums?.[k])&&p.sums[k]<=100*p.evaluated+1e-6)){multiState.evaluated=p.evaluated;multiState.rounds=p.rounds;multiState.sums={...p.sums};if(p.last&&validNum(p.last.generation)&&validNum(p.last.front)&&MULTI_AXES.includes(p.last.axis)&&MULTI_AXES.every(k=>validNum(p.last.means?.[k])&&p.last.means[k]<=100))multiState.last=clone(p.last);multiState.audits=Array.isArray(p.audits)?p.audits.filter(a=>a&&validNum(a.generation)&&ENGINE_TYPES.includes(a.type)&&validScores(a.selected)&&validScores(a.fresh)&&validNum(a.agreement)&&a.agreement<=100&&validNum(a.distance)&&a.distance<=1&&validNum(a.ms)).slice(-120).map(clone):[];multiState.coe47=coe47Restore(p.coe47);multiState.comparison=comp46Restore(p.comparison);}multiRefresh();}
function multiRefresh(){let e=$('multiStatus');if(!e)return;let s=multiState,a=s.audits.at(-1);e.textContent=`다중 평가 · ${s.evaluated.toLocaleString()}개 · 해상도 검증 ${s.audits.length}회(최근 기록)`;$('multiDetail').textContent=s.last?`G${s.last.generation} · 강조: ${MULTI_LABEL[s.last.axis]} · 비지배 후보 ${s.last.front}개 · `+MULTI_AXES.map(k=>`${MULTI_LABEL[k]} ${s.last.means[k].toFixed(1)}`).join(' / '):'V0.34에서 새 평가 통계를 기록합니다. 기존 QD 점수는 변경하지 않습니다.';$('multiAuditDetail').textContent=a?`G${a.generation} · ${ENGINE_NAMES[a.type]} · 64/96 해상도 RGB 블록 일치도 ${a.agreement.toFixed(1)}% · 96 해상도 선택/신규 후보: `+['structure','scale','local'].map(k=>`${MULTI_LABEL[k]} ${a.selected[k].toFixed(1)}/${a.fresh[k].toFixed(1)}`).join(' · ')+` · ${Math.round(a.ms)}ms`:'25세대마다 선택 후보와 같은 엔진의 신규 후보를 96×96에서 평가합니다. 학습 선택에는 반영하지 않습니다.';$('multiCSV').disabled=!s.audits.length;coe47Refresh();comp46Refresh();}
function coe47Refresh(){
  const c=multiState.coe47;
  $('coe47Detail').textContent=$('multiEnabled').value!=='1'?'다중 평가를 켜면 평가 기준을 적용합니다.':
    $('coe47Enabled').value!=='1'?'고정 평가 · 5개 항목에 같은 비중을 줍니다.':
    '공진화 · 평균 점수가 낮은 항목을 다음 세대에 더 반영합니다. 전체 점수 중 12%에 적용 · '+
    MULTI_AXES.map((k,i)=>MULTI_LABEL[k]+' '+(100*c.weights[i]).toFixed(1)+'%').join(' / ')+
    ' · 같은 후보에서 고정 평가와 1위가 달랐던 횟수 '+c.changed+'/'+c.rounds+'회';
}
function initMulti(){
  for(const key of ['coe47Enabled','multiEnabled'])$(key).addEventListener('change',coe47Refresh);
$('multiCSV').onclick=()=>{let keys=['generation','type','agreement','distance','ms'],h=[...keys,...['selected','fresh'].flatMap(t=>['structure','scale','local'].map(k=>t+'_'+k))];let rows=multiState.audits.map(a=>[...keys.map(k=>a[k]),...['selected','fresh'].flatMap(t=>['structure','scale','local'].map(k=>a[t][k]))]);download(new Blob([h.join(',')+'\n'+rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}),'pattern-multieval.csv');};comp46Init();multiRefresh();}


// V0.46: isolated, seeded, paired mutation-intensity experiments.
const COMP46_CAP=128,COMP46_PERIOD=16,COMP46_SIZE=48,COMP46_RATE=.25,COMP46_LOW=.15,COMP46_HIGH=.45;
const COMP46_AXES=['structure','scale','local','distance'];
function comp46Pair(parent,seed){
  const control=clone(parent),intervention=clone(parent),r=rng(seed);
  let changed=0;
  for(let i=0;i<parent.layers.length;i++)for(const key of ['w','b']){
    for(let j=0;j<parent.layers[i][key].length;j++){
      const v=parent.layers[i][key][j];
      if(r()>=COMP46_RATE || (key==='w'&&v===0))continue;
      const z=normal(r);changed++;
      control.layers[i][key][j]=bound(v+z*COMP46_LOW);
      intervention.layers[i][key][j]=bound(v+z*COMP46_HIGH);
    }
  }
  return {control,intervention,changed};
}
function comp46RowValid(row){
  return !!row&&Number.isSafeInteger(row.generation)&&row.generation>=0&&
    Number.isInteger(row.seed)&&row.seed>=0&&row.seed<=4294967295&&
    Number.isInteger(row.parentSeed)&&row.parentSeed>=0&&row.parentSeed<=4294967295&&
    ENGINE_TYPES.includes(row.engine)&&Number.isSafeInteger(row.changed)&&row.changed>0&&row.changed<=100000&&
    [row.control,row.intervention].every(s=>s&&COMP46_AXES.every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=100));
}
function comp46Restore(p){
  const rows=[],seen=new Set();
  if(p?.version===1&&Array.isArray(p.rows))for(const row of p.rows.slice(-COMP46_CAP)){
    if(!comp46RowValid(row)||seen.has(row.generation))continue;
    seen.add(row.generation);
    rows.push({generation:row.generation,seed:row.seed,parentSeed:row.parentSeed,engine:row.engine,changed:row.changed,
      control:Object.fromEntries(COMP46_AXES.map(k=>[k,row.control[k]])),
      intervention:Object.fromEntries(COMP46_AXES.map(k=>[k,row.intervention[k]]))});
  }
  return {version:1,rows};
}
function comp46Commit(state,row){
  if(!comp46RowValid(row)||state.rows.some(a=>a.generation===row.generation))return false;
  state.rows=comp46Restore({version:1,rows:[...state.rows,row]}).rows;
  return true;
}
function comp46Stats(rows){
  const n=rows.length,mean=Object.fromEntries(COMP46_AXES.map(k=>[k,0]));let wins=0,ties=0;
  for(const row of rows){
    let delta=0;
    for(const k of COMP46_AXES){const d=row.intervention[k]-row.control[k];mean[k]+=d/Math.max(1,n);if(k!=='distance')delta+=d/3;}
    if(delta>1e-9)wins++;else if(Math.abs(delta)<=1e-9)ties++;
  }
  return {n,mean,wins,ties,losses:n-wins-ties};
}
async function comp46Audit(pop,gen,seed,job){
  if($('comp46Enabled').value!=='1'||gen%COMP46_PERIOD!==0||autoCancel||multiState.comparison.rows.some(r=>r.generation===gen))return null;
  const eligible=pop.filter(g=>valid(g)&&(getEngine(g).type==='neural'||getEngine(g).blend<1));
  if(!eligible.length)return null;
  const r=rng((seed^gen^0x46c0a7)>>>0),parent=eligible[Math.floor(r()*eligible.length)],pairSeed=uint(r),pair=comp46Pair(parent,pairSeed);
  if(!pair.changed||!valid(pair.control)||!valid(pair.intervention))return null;
  const original=await multiRender(parent,COMP46_SIZE,job);if(!original)return null;
  const a=await multiRender(pair.control,COMP46_SIZE,job);if(!a)return null;
  const b=await multiRender(pair.intervention,COMP46_SIZE,job);if(!b||autoCancel||job!==analysisJob)return null;
  const score=x=>({structure:x.signals.structure,scale:x.signals.scale,local:x.signals.local,distance:100*clamp01(visDist(original.visual,x.visual))});
  const row={generation:gen,seed:pairSeed,parentSeed:parent.seed,engine:getEngine(parent).type,changed:pair.changed,control:score(a),intervention:score(b)};
  return comp46RowValid(row)?row:null;
}
function comp46Refresh(){
  const status=$('comp46Status');if(!status)return;
  const rows=multiState.comparison.rows,s=comp46Stats(rows);
  status.textContent='독립 비교 실험 · '+s.n+'쌍 (최근 '+COMP46_CAP+'쌍 한도)';
  $('comp46Detail').textContent=s.n?('강한 변이 − 약한 변이 평균: '+COMP46_AXES.map(k=>(MULTI_LABEL[k]||'부모와의 거리')+' '+s.mean[k].toFixed(2)).join(' / ')+' · 구조 지표 승/무/패 '+s.wins+'/'+s.ties+'/'+s.losses):'16세대마다 동일 부모에서 두 변이 강도를 비교합니다. 실험 결과는 학습에 반영하지 않습니다.';
  $('comp46CSV').disabled=!s.n;
}
function comp46Init(){
  $('comp46CSV').onclick=()=>{
    const keys=['generation','seed','parentSeed','engine','changed'],sides=['control','intervention'];
    const header=[...keys,...sides.flatMap(s=>COMP46_AXES.map(k=>s+'_'+k))];
    const rows=multiState.comparison.rows.map(r=>[...keys.map(k=>r[k]),...sides.flatMap(s=>COMP46_AXES.map(k=>r[s][k]))]);
    download(new Blob([header.join(',')+'\n'+rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}),'pattern-comparison-v46.csv');
  };
  comp46Refresh();
}
