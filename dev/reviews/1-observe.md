# Round 1 observation — selection beyond the winner

Main `33ad58b9170d799442cf98f5fae50129974fc721`, 2026-12-12. All eight task receipts match their branch heads. Queue exhausted. Task run 48944021159, release 48944141246, main 48944228027 and Pages 48944226943 cover the V0.47 rollout.

## Evidence and priority

UPSA stage 1 ranks claim recovery 27, long-run evidence 26, review transitions 21 and mobile evidence 20. These ordinal scores predate the authorized recovery documented in dev/results/v047-coevolution.json. The failed empty reservation (47366074465) has a completed receipt and no live lock blocks work. Keep explicit handoff as a risk for future claims. Transition enforcement and device costs remain open. Prioritize the long-run evidence gap because it affects decisions about enabling adaptation and investing in further search policies.

The task result reported 10 winner changes in 1,000 synthetic populations. In src/multi-evaluation.js, multiRank adjusts the 12% balance term and multiCommit tracks winner disagreement. In src/core.js, runAuto uses the top ceil(population × policy.parents) as a pool. Elite preservation, archive draws and immigration can also affect offspring. Winner counts alone miss some changes in eligibility.

## Paired sensitivity probe

Run the block below with Node from the repository root at the recorded commit. Each seed starts with equal weights. Both arms see identical inputs. The fixed arm uses the original scoring function. Low synthetic structure deliberately stresses adaptation. Visual distance is stubbed. Four of twelve candidates enter the illustrative pool. Counts are ordered by neither change, pool only, winner only, both.

| Seed | Neither | Pool only | Winner only | Both |
|---|---:|---:|---:|---:|
|47|246|2|2|0|
|48|245|4|1|0|
|49|247|1|2|0|
|50|245|4|1|0|
|51|245|3|2|0|
|52|245|4|1|0|
|53|246|1|3|0|
|54|246|3|1|0|
|Total|1965|22|13|0|

In 22 of 2,000 cohorts, eligibility changed with the same winner. In 13, the winner changed within the same pool. These are constructed counterexamples. The cohorts share evolving weights within each seed and lack rendered patterns, actual breeding and independent outcomes. No estimate of real discovery gain, battery cost or general disagreement frequency follows.

## Question for design

Under equal evaluation budgets and paired initial seeds, does adaptive scoring increase distinct discoveries on an independent frozen holdout relative to fixed scoring? Distinguish eligibility, actual parent use and offspring outcomes. Track time and memory separately. Retain negative and null results. The existing resolution check and V0.46 mutation audit address narrower questions. Consider this decomposition as a future UPSA stage 2 case.

```js
const fs = require('node:fs')
const vm = require('node:vm')
const source = fs.readFileSync('src/multi-evaluation.js','utf8')
let adaptive = false
const context = vm.createContext({
  $: key => ({value: key === 'multiEnabled' || adaptive ? '1' : '0'}),
  clamp01: x => Math.min(1,Math.max(0,x)),
  visClosest: x => x / 4, visDist: () => 1
})
vm.runInContext(source.slice(0,source.indexOf('function multiAudit(')).trimEnd().replace(/async$/, ''),context)
for (let seed = 47; seed <= 54; seed++) {
  let state = seed
  const draw = () => (state = (Math.imul(state,1664525)+1013904223) >>> 0) / 2**32
  vm.runInContext('multiState=multiEmpty()',context)
  const counts = [0,0,0,0]
  for (let g=0; g<250; g++) {
    context.generation = g
    const entries = Array.from({length:12}, () => ({
      visual:draw(), multi:{structure:30*draw(),scale:100*draw(),local:100*draw()}
    }))
    const input = entries.map((_,i) => ({i,baseQ:100*draw(),score:100*draw()}))
    const rank = enabled => {
      adaptive = enabled
      const rows = input.map(row => ({...row}))
      context.multiRank(rows,entries)
      return rows
    }
    const fixed = rank(false), adapted = rank(true)
    const winner = fixed[0].i !== adapted[0].i
    const pool = new Set(fixed.slice(0,4).map(a=>a.i))
    const different = adapted.slice(0,4).some(a=>!pool.has(a.i))
    counts[2*Number(winner)+Number(different)]++
    const means = {}
    for (const axis of ['structure','scale','local','novelty','legacy'])
      means[axis] = adapted.reduce((s,a)=>s+a.multi[axis],0)/12
    context.coe47Update(vm.runInContext('multiState.coe47',context),means,winner)
  }
  console.log(seed,counts)
}
```
