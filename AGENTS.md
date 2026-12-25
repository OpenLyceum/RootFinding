# AGENTS.md — Root Finding

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

Root Finding (`root-finding`) has one screen per method: Bisection, Newton, False Position, Secant, Fixed-Point and Brent. Each screen shares the model and view and keeps its own state.

- **Examples:** two well-behaved roots (cubic, cos x − x), plus examples showing where a method fails or slows:
  - eˣ − 10 for the bracketing methods and Secant
  - the nearly fixed endpoint, for False Position only
  - for Newton: a repeated root, a 2-cycle, atan x overshooting, and a start where f′ ≈ 0
  - for Fixed-Point: a neutral map with |g′| = 1, and a repelling one with |g′| > 1
- **Newton's f′:** the student may type f′ or leave it blank for a numerical derivative. A typed f′ that disagrees with f's slope near x₀ is flagged in the setup note but still used, so a wrong derivative can be studied.
- **Status:** a 2-cycle reports `cycle`. A repeated estimate reports `stagnation`, unless it is a root found to rounding error, which reports `precision` and counts as found. False Position converges on the movement of the estimate, not the bracket width. Fixed-Point shows |g′(xₙ)| in the status line.
- **Playback:** Step, Run and Restart, plus a Slow/Normal/Fast speed row (⅓×, 1×, 3× the Run pace). Restart and Apply keep the chosen speed; Reset All restores it.
- **Tolerance:** 10⁻³, 10⁻⁶ (default) or 10⁻¹⁰, chosen beside Apply. Changing it replays the run to the same step under the new tolerance, so a converged run can continue to a tighter one. The error plot's dashed line follows it. `RootSolver` takes it as a constructor argument (default `TOLERANCE`).
- **Trail:** with the Trail checkbox (on by default), earlier estimates are ticked and numbered on the x-axis (newest numbers win when crowded).
- **History:** the table's Order column estimates p from three successive step sizes (movement for False Position, “—” for Brent). "Error plot" swaps the table for log₁₀|f(xₖ)| against k, with the tolerance drawn as a dashed line.

## Key files

- `src/common/model/solver.ts` implements one update per method and owns algorithm state.
- `src/common/model/RootFindingModel.ts` owns applied and draft inputs, playback, and run history.
- `src/common/model/expressions.ts` parses the bounded single-variable arithmetic language.
- `src/common/view/RootFindingScreenView.ts` and `IterationGraph.ts` provide the shared interface.
- `src/i18n/StringManager.ts` exposes localized Properties. Add labels to all three locales.
- The six top-level screen folders wrap the shared model and view with independent state.
- `src/main.ts` opens Bisection by default and defers to Joist when a link supplies `screens` or `initialScreen`.

## Predict, then reveal

Each screen asks "Will it find the root?" before the first step. The question takes the Step/Run/Restart row until it is answered, and the verdict shows in the status line. The answer comes from a dry run of a fresh solver (`model.outcome`). A new example, or applying a different problem, asks again; the answer buttons are disabled while edits are pending. A handle move, tolerance change or Restart asks again only at step 0 and only if the outcome no longer matches the verdict.

The `predictFirst` query parameter / Preferences → Simulation checkbox (default on) skips the question for demonstrations; `tolerance` sets the starting (and Reset All) tolerance. Both are documented in `src/preferences/rootFindingQueryParameters.ts` and [`doc/implementation-notes.md`](doc/implementation-notes.md).

`src/common/model/Prediction.ts` (the commitment and its verdict, judged when made; listed properties re-arm it) is shared by the math sims. Keep the copies identical and copy a fix to every sim that has it.

## Compliance carve-outs

None. This sim follows the template, the compliance audit and the skill probes without approved deviations.

## Testing

`tests/common/model/solver.test.ts` and `playback.test.ts` cover all six methods, tolerances and replay; `tests/outcome-prediction.test.ts` and `tests/prediction.test.ts` cover outcome predictions; `tests/common/model/convergence.test.ts` covers False Position convergence, the precision limit and the Order column; `tests/browser/root-finding.spec.ts` covers browser and keyboard flows; `tests/memory-leak.test.ts` covers disposal. Details in [`doc/implementation-notes.md`](doc/implementation-notes.md).

## Accessibility

Follow [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md): PDOM names, per-screen `*ScreenSummaryContent`, and keyboard-help content. Document any intentional deviations under Compliance carve-outs.
