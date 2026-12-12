# Changelog

## V0.47 research — round 1 design
- Propose an isolated paired trial with held-out spatial coverage, replay controls and resource limits. Advance to critique before implementation.

## V0.47 research — round 1 observation
- Record a reproducible eight-seed probe of winner and parent-pool disagreement in dev/reviews/1-observe.md. Advance review to design.

## V0.47 — evaluation criteria coevolution
- Optional adaptation uses prior population means to adjust five weights within 4–36% of the balanced term. This term contributes 12% of the score. Fixed scoring remains the default.
- Count first-place disagreements on identical candidates. This does not establish long-run improvement. Resolution and paired mutation audits remain isolated.
- Preserve earlier formats and database identifiers. Export v47, cache 0.47.1. Add legacy, control, bound, isolation and offline persistence checks.
- User-authorized recovery of an empty task reservation. The initial scope check failed because the task result was absent. Follow up on safe handoffs in review.

## V0.46 development infrastructure — UPSA stage 1
- Add evidence-aware problem register, deterministic ordinal ranking and live task/release/main diagnostics; distinguish confirmed CI failure from evidence gaps, risks and reservations. No automatic recovery or app code changes.
- Include diagnosis in G CLI and evolution observation protocol, validate register in CI, add targeted regression tests. Future stages remain research targets.

## V0.46 development infrastructure — evolution bootstrap
- Add persistent review state and bounded review dispatcher after release/task integration; queue exhaustion now initiates observation rather than stopping, and periodic review is possible after four new receipts.
- Add observe/design/critique/schedule protocol, preserve safety boundaries, and test stage resume, precedence, state validation and new backlog progression. No autonomous background AI; no app or cache changes.

## V0.46 development infrastructure — G-only
- G now explicitly resumes pending integration before claiming new tasks, and attempts release after successful task CI in the same turn. M remains optional legacy syntax, never required.
- Add read-only exact-head G decision planner, integrate it into CLI claim gating and test release priority, lock preservation, exact workflow/commit checks and dependency progression.
- No app source, save schema or PWA assets changed; CI remains read-only. A later G resumes pending CI if the current interaction ends.

## V0.46 — 2026-12-04
- Independent paired mutation-strength audit every 16 generations, with matched seed and mutation mask; weak 0.15 versus strong 0.45 neural perturbation, fixed 48x48 metrics and distance from parent.
- Audit candidates are not selected or archived; optional switch, at most three extra renders per scheduled audit, recent 128 rows and CSV.
- Preserve previous save formats and IndexedDB identifiers; new v46 export and PWA cache 0.46.1.
- Integration CI covers seeded repeatability, isolated audit state, actual scheduled audit and checkpoint persistence in addition to previous regressions.
- Short-term neural perturbation comparison is not a full-policy trial. Mixed engines may ignore neural substrate; no claim of long-term advantage or device speed.

## V0.45 — 2026-12-04
- Cross-engine neural substrate transfer: copy a donor's neural layers into another engine; matched control retains architecture and activations, randomizes weights and biases. Six recipient families.
- Every eighth generation with at least six candidates, optionally replace two existing slots with one matched pair; no additional population evaluation. Retain recent 128 paired outcomes and pending pair in checkpoints.
- Preserve earlier save formats and IndexedDB identifiers; new v45 export and PWA cache 0.45.1.
- Retain V0.43 failure memory, V0.44 prediction and both space42 genotype versions. Integration CI includes actual paired evolution, pending checkpoint reload and paired outcome persistence.
- Pair outcomes are operational quality/novelty measures, not evidence of a long-run causal benefit. Real phone timing and personal checkpoint not tested.

## V0.44 — 2026-12-04
- Integrate hierarchical smoothed discovery probability with frozen offspring forecasts, bounded exploration bonus and held-out online calibration (Brier, baseline, ECE). Retain V0.43 failure memory.
- Add space42 genotype v2 with Gauss-Legendre mean quadrature, nested maximum sampling and precomputed hidden contributions; v1 rendering retained without migration.
- New v44 checkpoint export, earlier format allowlist and IndexedDB identifiers retained; PWA cache 0.44.1.
- Discovery is an operational proxy; online holdout is not a randomized policy trial. Real discovery-rate gains and mobile performance remain unmeasured. Nine samples may increase field calls by 80%.
- Integration CI includes old regression tests and synthetic forecast/legacy space42 compatibility and persistence assertions; refer to exact commit verification for results.

## V0.43 — 2026-12-04
- Integrate three independently verified tasks: bounded decaying strategy/engine failure memory, per-engine regression suite, cooperative preview/analysis render budget.
- Failure risk decays with 24-generation half-life; soft penalty preserves forced, random and untried exploration. Parent engine proxy is approximate. No discovery-rate improvement established.
- Rendering checks every 16 samples against an 8 ms target, not a hard latency cap. Session-only counters; no phone speed or thermal claim.
- New v43 export; v42 and earlier supported formats retained; storage identifiers unchanged. PWA cache 0.43.1.
- Integrated CI checks deterministic engine regression, synthetic legacy restore, offline reload and failure memory checkpoint persistence. See exact commit verification run; no private training data used.

## V0.42 infrastructure revision 2 — 2026-12-04
- Preserve the V0.42 index.html byte-for-byte; split source into 19 ordered fragments and add deterministic build/syntax checks.
- Shared task queue, atomic task branch reservation, scope and dependency guards, tested release-candidate promotion protocol and browser smoke verification.
- Bump PWA shell/cache to 0.42.2; research format and storage identifiers unchanged.
- Test status is recorded in GitHub workflow runs; no personal backup files committed.

## V0.42 — 2026-12-04
- Add a deterministic 3D/4D scalar-field engine with plane rotations, slice offsets, four field families and three rendering modes (slice, mean and max of five samples).
- Integrate the 22nd engine with creation, mutation, crossover, conversion, hybrid/DAG sources, engine scheduling and checkpoint validation.
- Preserve older save formats, existing IndexedDB identifiers and existing engines; save new checkpoints as v42.
- Bump PWA release and service-worker cache to 0.42.1.
- Local Chromium test (PWA bootstrap replaced by generate for engine tests): 72/72 distinct and reproducible 16x16 outputs, all 24 field/dimension/view combinations, 240 valid offspring, invalid dimension rejected, hybrid/DAG sampling passed. Restored G29439, trained 22 generations to G29461 (3 evaluations of space42), exported and reimported v42 JSON, zero page errors. Real PWA update, IndexedDB migration and phone thermal behavior not verified by this test.
- Projection is bounded sampling, not exact volume rendering. No claim of improved long-run diversity.

## V0.41 PWA baseline
- 21 engines including reaction-diffusion; offline shell and checkpoint-protected update mechanism.
