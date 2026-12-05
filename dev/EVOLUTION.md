# Development ecosystem — staged research protocol

Goal: evolve pattern generation, research methods, and development infrastructure using evidence rather than version numbers. The user uses G only. The app's local learning and GitHub development are distinct loops; no background language-model agent is created by this protocol.

## Review cycle (one stage per substantive G)
The read-only dispatcher uses dev/evolution.json, main completion receipts and live refs. A verified release and verified task integration always precede review. Start a review when the queue is exhausted, or after reviewEvery new integrated tasks if no task is claimed. Active reviews resume before new claims. Do not interrupt another worker, or manufacture work to satisfy a version number.

1. Observe: use UPSA problem triage (dev/UPSA.md), read current source, roadmap, exact CI/results, and known failures; separate measured evidence from hypotheses. Identify the most consequential bottleneck across app, research, and development infrastructure. Save dev/reviews/<round>-observe.md with main SHA, evidence references, uncertainties, baseline and candidate research question. Increment round, set phase design.
2. Design: compare at least two feasible approaches including doing nothing; specify acceptance metrics, resource budget, test plan, rollback and affected files. Save <round>-design.md and set phase critique. No implementation in this stage.
3. Critique: inspect the evidence and design adversarially, preferably in a separate G/context. Look for regressions, proxy gaming, confounds, mobile costs, excessive scope and test leakage. Save <round>-critique.md. Reject or narrow weak designs (return to design), or set phase schedule. Independent reviewer identity is not guaranteed when the same model is used.
4. Schedule: translate accepted proposals into small tasks with exact scope, dependencies, target, acceptance criteria and reproducible test plans. Append validated tasks to dev/tasks.json; preserve existing task IDs, completed receipts and claimed scopes. Validate queue and explicitly document why each new task is useful. Save <round>-schedule.md. Set phase idle and reviewed to current completed task IDs only in the same tested commit. If no defensible task exists, report that rather than fabricating progress. Existing review records are append-only; revisions use new files or Git history, not silent erasure.

Every stage has a bounded deliverable. An infra-only review transition is a separate tested release candidate using the atomic release/<main-sha> lock and non-forced promotion. The main app version, save format and PWA assets stay unchanged when no app assets change. Never advance a phase merely because a plan was written in chat; require committed records and CI. If the turn ends before CI completes, next G inspects the immutable candidate.

## Scope of self-improvement
- App: better generation, representations, learning, memory, transfer and controlled experiments.
- Research: stronger baselines, multiple seeds, held-out metrics, performance/resource measurement, failure memory and reproducibility.
- Development: queue quality, modularity, build/test speed, release orchestration, handoff, risk detection and review scheduling. Propose infrastructure changes explicitly in review and implement in isolated infrastructure releases with dedicated tests; don't bypass task scope.
- Roadmap: a research hypothesis, not a binding list. Revise using evidence; keep the version history and distinguish implemented mechanisms from demonstrated improvements.

## Non-negotiable boundaries
Keep local personal learning data private, retain supported saved formats or provide verified migration, preserve original rendering semantics for old genes, keep non-forced exact-head release checks and independent regression baselines. Never relax these just to pass a candidate or improve a metric. Changes to security/permissions, external API spending, or removal of mandatory verification require explicit user authorization. Changing a metric requires retaining the old baseline for comparison. No automatic broad deletion, force-push, secret collection, or unbounded execution.

## Bootstrap milestones
A. Review dispatcher and persistent state (this infrastructure revision).
B. Run the first actual review cycle after V0.47, produce evidence-backed next tasks and test queue extension.
C. Strengthen review transitions/record schema and failure recovery, then implement measured bottlenecks (including isolation/automation if justified).
D. Evaluate whether the review loop improves delivery quality and research outcomes; adjust cadence or split roles based on evidence.

This is an initial coordination mechanism, not proof of autonomous scientific research or self-optimizing development. GitHub CI may run after chat ends; AI planning/writing still requires a G interaction.
