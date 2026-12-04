# Development infrastructure

- `src/order.txt`: deterministic concatenation order of 19 source fragments. Existing classic-script scope and execution order are preserved. These are source partitions, not independently importable modules.
- `node dev/build.mjs`: reconstructs index.html, checks inline JS, pwa.js and sw.js syntax. `--check` rejects stale artifacts.
- `node --test dev/queue.test.mjs`: queue/dependency/scope regressions.
- `node dev/queue.mjs`: read live plan with authenticated GitHub CLI. `claim` atomically reserves a task branch.
- `node dev/guard.mjs task/<id>`: exact diff scope guard, run from a Git checkout with origin/main.
- `python tests/smoke.py`: real Chromium local HTTP smoke test, legacy-format synthetic checkpoint, two training generations, checkpoint/reload and offline reload. Install playwright and Chromium first.
- Main remains deployable. Task branches contain source only; integration branches contain rebuilt artifact plus receipts. See AGENTS.md for G/M/S.
- Queue state derives from actual branch refs and main receipts. Branch existence prevents cooperating agents from double-claiming; this is not a general distributed scheduler or an authorization boundary. No stale-lock auto-stealing. A later agent can inspect tested immutable release candidate. Workflows are read-only and do not self-promote main.
