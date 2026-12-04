"""Seeded per-engine regression; invoked by smoke.py in a synthetic context."""
import json

CHECK = r"""() => {
  const points = [-1, -.5, 0, .5, 1].flatMap(y => [-1, -.5, 0, .5, 1].map(x => [x,y]));
  const check = (ok, label) => { if (!ok) throw Error(label); };
  const equal = (a,b) => a.length === b.length && a.every((v,i) => v === b[i]);
  const sample = (f, label) => {
    const out = new Float64Array(4 * points.length).fill(NaN);
    points.forEach(([x,y],i) => f(x,y,out,i*4));
    check(out.every(Number.isFinite), label+' nonfinite/unwritten RGBA');
    check(out.every((v,i) => i%4 !== 3 || v === 255), label+' alpha');
    return Array.from(new Uint8ClampedArray(out));
  };
  const render = (g,label) => {
    check(valid(g),label+' invalid');
    const f = compile(g), a = sample(f,label);
    check(equal(a,sample(f,label)),label+' repeated render');
    check(equal(a,sample(compile(g),label)),label+' independent compile');
    return a;
  };
  const opt = {mode:'blend',target:'all',rate:.45,strength:.3,metaSwitch:0,metaEngineRate:.45};
  const rows = [];
  for (const t of ENGINE_TYPES) {
    for (const seed of [17, 42, 2027]) {
      const label = t+'/'+seed, a = univFresh(t,rng(seed),0), b = univFresh(t,rng(seed+1),0);
      const before = JSON.stringify(a), donor = JSON.stringify(b), pixels = render(a,label);
      const copy = JSON.parse(before);
      check(equal(pixels,render(copy,label+' JSON')),label+' roundtrip pixels');
      for (const [kind,other] of [['mutation',null],['crossover',b]]) {
        const child = offspring(a,other,rng(seed+100),opt,1);
        check(getEngine(child).type===t,label+' '+kind+' type');
        render(child,label+' '+kind);
      }
      check(JSON.stringify(a)===before && JSON.stringify(b)===donor,label+' parent modified');
      rows.push({engine:t,seed});
    }
  }
  check(new Set(rows.map(r=>r.engine)).size===ENGINE_TYPES.length && ENGINE_TYPES.length>=22,'engine coverage');
  return {rows,points:points.length};
}"""

LEGACY = r"""async () => {
  const checkpoint = labExperiment();
  const types = ['neural','graph','nca','hybrid','dag','phys41'];
  checkpoint.format = 'pattern-lab-pop-v41';
  checkpoint.genomes = types.map((t,i)=>univFresh(t,rng(300+i),0));
  delete checkpoint.genomes[0].engine;
  checkpoint.parents = [];
  const pixels = g => {const f=compile(g),a=new Uint8ClampedArray(36);for(let i=0;i<9;i++)f(i%3-1,Math.floor(i/3)-1,a,4*i);return Array.from(a);};
  const expected = JSON.stringify(checkpoint.genomes.map(pixels));
  await labRestoreExperiment(JSON.parse(JSON.stringify(checkpoint)));
  if (!genomes.every(valid) || JSON.stringify(genomes.map(pixels))!==expected || generation!==checkpoint.generation) throw Error('v41 synthetic restore regression');
  return types;
}"""

def run(page):
    result = page.evaluate(CHECK)
    assert len(result['rows']) >= 66, result
    legacy = page.evaluate(LEGACY)
    assert len(legacy) == 6, legacy
    print(json.dumps({'engine_regression': result, 'legacy_v41_engines': legacy}, ensure_ascii=False))
