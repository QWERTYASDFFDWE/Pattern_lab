# Development infrastructure

- `src/order.txt`: deterministic concatenation order of 19 source fragments. Existing classic-script scope and execution order are preserved. These are source partitions, not independently importable modules.
- `node dev/build.mjs`: reconstructs index.html, checks inline JS, pwa.js and sw.js syntax. `--check` rejects stale artifacts.
- `node --test dev/queue.test.mjs`: queue/dependency/scope regressions.
- `node dev/queue.mjs g`: read live G decision and task plan with authenticated GitHub CLI. `claim` atomically reserves a task branch only if the decision permits new development. `dev/g-plan.mjs` prioritizes exact verified releases and ready tasks over new claims. The plan is advisory; full diff/receipt checks and writes remain the agent's responsibility.
- `node dev/guard.mjs task/<id>`: exact diff scope guard, run from a Git checkout with origin/main.
- `python tests/smoke.py`: real Chromium local HTTP smoke test, legacy-format synthetic checkpoint, two training generations, checkpoint/reload and offline reload. Install playwright and Chromium first.
- Main remains deployable. Task branches contain source only; integration branches contain rebuilt artifact plus receipts. See AGENTS.md for G-only routine workflow (M legacy, S read-only).
- Queue state derives from actual branch refs and main receipts. Branch existence prevents cooperating agents from double-claiming; this is not a general distributed scheduler or an authorization boundary. No stale-lock auto-stealing. A later agent can inspect tested immutable release candidate. Workflows are read-only and do not self-promote main.

- `dev/evolution.json`, `dev/evolution-policy.mjs`, [EVOLUTION.md](EVOLUTION.md): persistent review cadence and four-stage dispatcher. CLI reads queue and review state from the observed main SHA. Reviews are agent-executed in separate G turns, not unattended AI execution.

- `dev/problem-triage.mjs`, `dev/problems.json`, [UPSA.md](UPSA.md): evidence-backed ranked problem register and exact-head live diagnostics; CLI reports problems alongside the G action. Ranking is advisory; lock and release policy remains unchanged.
