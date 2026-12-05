# UPSA — problem-solving architecture
Stage 1: evidence-aware problem discovery and triage. Implemented code: problem-triage.mjs; seed register: problems.json. Use the live queue command (node dev/queue.mjs g) or equivalent exact-head API checks each G. Reconcile historical register entries against the latest source; they are recorded research concerns, not guaranteed current facts. Add/revise entries only with cited commit and evidence in a verified infrastructure release. Avoid duplicate concerns and preserve Git history. Never upload private learning data.
## Decision rubric
Ordinal 1–4: impact (local to mission-critical), reach (single subsystem to ecosystem), urgency (deferrable to blocking), confidence (hypothesis to directly documented), effort (small to substantial). Score = 3 impact + 2 reach + 2 urgency + confidence − effort. This is an initial heuristic, not a calibrated probability, performance score, or proof of root cause. Live release/main failures and work-blocking reservations get separate tier 0 triage; registered issues tier 1; nonblocking pending work tier 2. Tier 0 means investigate first, not permission to change someone else's branch. A branch at main is an observed reservation, never evidence that the worker abandoned it. Verification failure establishes a failed check, not the cause. Missing CI is unresolved. Maintain existing release locks and no-force rules.
## Use with G
Inspect live diagnosis along with the G decision. Ready releases/tasks still get verified integration first. A blocker prompts diagnosis or a safe handoff; never steal a lock. In an evolution observe stage use the highest-value grounded problem to set the research question, compare with other candidates and document why selected. Low confidence calls for evidence gathering, not immediate code. Revisit scores when evidence changes, retain resolved records via Git history. Problem triage is advisory, not automatic code generation.
## Next stages
2. Problem decomposition and persistent solution tree (problem IDs, hypotheses, dependencies, acceptance tests).
3. Multiple independent hypotheses and comparison.
4. Independent experiments and counterexamples.
5. Failed approaches and reusable solution knowledge.
6. Adaptive effort allocation.
7. Meta-evaluation of the problem-solving system.
8. Full integration and measured evaluation.
Use G to continue these stages during the evolution review process, without requiring manual role assignments; prefer completing pending safe integrations. If all work is blocked, diagnose rather than fabricate progress. Stage 1 alone does not implement the remaining stages, automated recovery or autonomous reasoning. Stage 2 is the next infrastructure research target.
