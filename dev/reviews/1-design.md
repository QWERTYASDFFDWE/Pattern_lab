# Round 1 design — does adaptive ranking increase held-out coverage?

Base `9fd9c4d1ac62e104efed0fb5c74e4e3d64bcf35a`. UPSA issue `research-long-run-evidence`. Proposed protocol for critique. No trial outcomes yet.

## Decision and alternatives

The [observation](1-observe.md) found 22 pool-only and 13 winner-only changes in 2,000 synthetic cohorts. The uncertainty concerns descendants. Three options have different costs and inferential limits.

| Option | Extra work | Evidence available |
|---|---|---|
| Keep V0.47 counters | Zero | Winner disagreements on one trajectory |
| Replay both rankings on each rendered cohort | One additional ranking per generation | Pool and ordering sensitivity, no alternative descendants |
| Paired isolated browser trajectories | Two runs per seed plus offline scoring | Effects on realized offspring and coverage under a specified configuration |

Choose paired trajectories with replay as a secondary diagnostic. The null is zero paired change. Reweighting could expand coverage by rescuing underrepresented structures, reduce it by rewarding noise, or change eligibility without affecting draws. Investigate these in order through selection, actual parent use and valid offspring coverage. Keep the original V0.47 fixed score as control throughout.

## Locked comparison proposed for review

1. Pin the app commit, Chromium build, test harness, complete settings and scorer hashes before collecting evaluation results. Use two pilot seeds 9001–9002 solely for instrumentation and resource checks. Freeze any revision through review before opening evaluation seeds 9101–9116. Never reuse inspected evaluation seeds for tuning.
2. For each seed, create one synthetic v47 checkpoint from a clean profile with 12 neural genomes from univFresh using a seeded stream, generation zero, empty archives and uniform weights. Set evoSeed explicitly. Load identical copies with labRestoreExperiment into separate fresh browser contexts. Compare normalized initial genome, memory and settings hashes. Exclude only clocks and the treatment toggle. Disable network after local load. Discard contexts after each arm.
3. Enable multiEnabled in both arms. Toggle only coe47Enabled between fixed and adaptive. Lock elite on, autoParents at 33% (ceil of 3.96 gives four), searchMode set to novelty, map sampling and immigration zero, meta switching, strategy, transfer, open search, learned scoring, extra audits and automatic saving off. Verify realized pool size four and log any unexpected path. Reject unsupported settings during pilot. Alternate execution order by seed parity. Allow downstream RNG divergence. Never copy states between arms after initialization.
4. Run production runAuto for 64 completed generations per arm. Require autoEvaluations delta 768 and exactly 12 candidates each generation. Capture evaluated cohorts 0–63 before replacement. Exclude the unevaluated final children. Log same-cohort fixed versus adaptive top four, order and winner using cloned inputs and prior weights. Record selected parent indices at breeding time, distinguishing elite copies and second parents. Compare draws across arms only while cohort identities match. After divergence report within-arm summaries. Instrument only the test copy with unique source anchors and fail on missing or repeated anchors. Verify identical genome traces with instrumentation disabled.

## Independent endpoint

Score captured genomes after evolution in an isolated evaluator. Use production compile on a fixed 48 by 48 pixel-center grid spanning [-1,1]². Never expose scores or descriptors to selection. Reject nonfinite channels before byte conversion, invalid genotypes and wrong alpha as run failures. Convert RGB bytes to luminance (0.2126 R + 0.7152 G + 0.0722 B) / 255. Average into a 6 by 6 grid of disjoint 8 by 8 blocks. A pattern qualifies when the population standard deviation of the 36 means is at least 0.06. Label each block by whether it exceeds their mean. Use the row-major 36-bit string as a cell key.

Seed each arm's seen set with qualifying initial cells. Primary Y is the count of additional distinct qualifying cells across cohorts 1–63. Count each once per arm, irrespective of engine metadata. Report all paired differences Y(adaptive) − Y(fixed), mean, median, wins/ties/losses, and qualifying fraction. Report sensitivity to one-bit neighbors by also counting cells at Hamming distance at least two from all previously accepted keys in generation/index order. This secondary analysis cannot replace the primary. Spatial brightness coverage can miss color novelty and overcount boundary noise. Conclusions apply only to this neural configuration and horizon.

Use the 16 seed pairs as units. Compute a descriptive 95% percentile interval from 10,000 paired mean resamples with replacement using a pinned RNG seed 9247. Advance to independent replication only if mean gain is at least 3 cells, lower bound exceeds zero, mean qualifying fraction falls by at most 0.02 absolute and median paired runtime ratio is at most 1.10. These proposed practical thresholds are provisional. Otherwise report negative or inconclusive evidence. A positive screen still requires independent replication before any default change.

## Budget, checks and rollback

- Evaluation budget is 24,576 candidate evaluations and 24,576 offline renders (56,623,104 pixel samples). Pilot, controls and reruns are accounted separately. Run serially on a development machine, with a 30-minute wall limit for the evaluation batch, 2 GiB process-tree RSS cap and 64 MiB temporary storage cap. Stream one arm at a time. Record elapsed time, peak RSS, render count and failures. Stop on a cap breach or incomplete pair. Preserve diagnostics and withhold the aggregate decision. No automatic phone workload. Phone thermal evidence remains open.
- Pilot gates include fixed/fixed and adaptive/adaptive deterministic replay, reversed order, fresh-profile isolation, generation-32 save/restore versus uninterrupted traces, and scorer on/off invariance. Validate constant, repeated, checkerboard, split-field, threshold-boundary and corrupt fixtures. Test duplicate parent IDs and ties, forced timeout, budget mismatch and counter drift. Preserve existing CI, legacy restoration and offline checks.
- Proposed future files are tests/coevolution-trial.py, tests/coevolution-holdout.py and tests/coevolution-fixtures.json. Keep full runs opt-in outside routine CI. Schedule exact scopes and dependencies only after critique. Store aggregate synthetic results, settings, hashes and failures in a versioned research record. Keep personal data out of all fixtures.
- Rollback by disabling the optional harness and reverting its isolated change through verified release. Retain the trial record, V0.47 fixed baseline and prior tests. Revisit only through a versioned design amendment if resource feasibility, deterministic replay or metric validity fails.
