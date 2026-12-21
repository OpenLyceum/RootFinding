# Root Finding — Implementation Notes

How the six method screens share one solver, expression compiler and view, replay iterations live,
and gate playback behind an outcome prediction. Algorithms, presets and stopping criteria are in
[model.md](./model.md).

## Architecture

Each of the six screens (`src/bisection/`, `src/newton/`, `src/false-position/`, `src/secant/`,
`src/fixed-point/`, `src/brent/`, all extending `src/common/RootFindingScreen.ts`) instantiates
`RootFindingModel` with its method key and renders `RootFindingScreenView` with independent state.
`src/main.ts` opens Bisection by default while deferring to Joist when `?screens` or
`?initialScreen` is supplied.

| File | Responsibility |
|---|---|
| `src/common/model/expressions.ts` | Bounded (`≤ 160` char) single-variable tokenizer and recursive-descent closure compiler (`x`, `pi`, `e`, `+ − * / ^`, `abs`, `sqrt`, `cbrt`, `exp`, `log`, `sin`, `cos`, `tan`, `atan`) |
| `src/common/model/problems.ts` | Preset catalog (`presetsFor`, `presetInputs`), input validation (`validateInputs`), adaptive central-difference `numericalDerivative` and Newton `f′` mismatch detection |
| `src/common/model/solver.ts` | `RootSolver` state machine for all six methods, Brent fallback reason tracking, 2-cycle/stagnation/inconsistency detection and `Iteration` records |
| `src/common/model/RootFindingModel.ts`, `Prediction.ts` | Draft vs applied inputs, tolerance (`10⁻³`, `10⁻⁶`, `10⁻¹⁰`), dry-run `outcome` (`finds` / `fails`), `Prediction`, live `replay` / `moveStart`, trail toggle and `TimeModel` (`⅓×` / `1×` / `3×`) |
| `src/common/view/RootFindingScreenView.ts`, `IterationGraph.ts`, `StepGraphOverlay.ts`, `GraphViewport.ts`, `StartHandle.ts`, `StepExplanation.ts` | Responsive landscape/portrait layout, function/cobweb plot (`GRAPH_SAMPLES = 320`), geometric overlays and trails, auto/manual viewport, draggable x-axis seeds and localized step prose |

## Key design decisions

- **Dry-run outcome prediction (`model.outcome` + `Prediction`).** Before the first step, the
  playback row is replaced by the "Will it find the root?" prompt. `model.outcome` runs a *fresh*
  `RootSolver` to termination (`exact` / `converged` → `"finds"`, anything else → `"fails"`) so
  committing a prediction never advances `model.runProperty`. Selecting a new preset or making the
  first edit away from a preset re-arms the prompt; changing tolerance or dragging a handle after
  committing does not.
- **Draft vs applied inputs.** Typing an invalid formula or bracket surfaces inline validation
  without clobbering the active `RootSolver` or history table until **Apply** succeeds. On Newton,
  a typed `f′` that disagrees with `numericalDerivative` near `x₀` triggers a non-blocking mismatch
  note so students can deliberately run with an incorrect derivative.
- **Replay-to-step on tolerance or seed drag.** Changing `toleranceProperty` or dragging a
  `StartHandle` (`model.moveStart`) rebuilds `RootSolver` and replays `stepsTaken()` steps
  immediately (preserving the chosen playback speed), letting a run that already stopped at `10⁻³`
  resume toward `10⁻¹⁰` or letting students watch the cobweb/tangent geometry deform live.
- **Closure-compiled expressions, no `eval`.** `expressions.ts` compiles token streams into pure JS
  closures shared by `RootSolver` and `IterationGraph`, avoiding `Function`/`eval` CSP hazards.
  Preferences → Simulation (`RootFindingPreferencesNode`) displays localized expression-syntax help.

## Query parameters and preferences

Declared and documented in `src/preferences/rootFindingQueryParameters.ts`, which also exports
`hasScreenSelectionQueryParameter` (Joist's `initialScreen` / `screens` present), so `main.ts`
only forces Bisection when the link does not choose a screen.

| Parameter | Type (default) | Effect |
|---|---|---|
| `predictFirst` | boolean (`true`) | Live preference (Preferences → Simulation, `predictFirstProperty`). Off: the "Will it find the root?" question hides and Step/Run/Restart open immediately. `playPanel` ORs it with `prediction.revealedProperty`; turning it back on mid-run pauses playback. |
| `tolerance` | number (`1e-6`), one of `TOLERANCES` | Startup only: the tolerance every screen starts with and Reset All restores. `RootFindingScreen` passes it to `RootFindingModel`. Not a preference because the Tolerance menu already changes it live. |

Example: `?tolerance=1e-10&predictFirst=false`.

## Accessibility

- `RootFindingScreenSummaryContent` announces the method, active formula, solver status, latest
  estimate/residual, active bracket and prediction verdict.
- `StartHandle` supports both pointer drag and `KeyboardDragListener` (`leftRight`, step `5`, Shift
  `1`), clamping two-point brackets so `a < b` cannot invert; `RootFindingKeyboardHelpContent`
  documents Enter to apply, arrow/AD handle keys and combo boxes.

## Testing

- `tests/common/model/solver.test.ts` and `tests/common/model/playback.test.ts` — all six solvers,
  Brent fallback branches, presets, tolerances, numerical derivatives, mismatch warnings, stopping
  statuses, playback speeds, live replay and reset.
- `tests/outcome-prediction.test.ts` and `tests/prediction.test.ts` — dry-run `outcome` grading
  (without mutating `runProperty`), re-arming on preset/custom transitions, and shared `Prediction`
  behavior.
- `tests/TimeModel.test.ts` and `tests/memory-leak.test.ts` — clock unit tests and WeakRef/GC
  disposal for `TimeModel` and `RootFindingModel`.
- `tests/preferences.test.ts` — query-parameter defaults, `predictFirstProperty` reset, and the
  start-up tolerance surviving Reset All.
- `tests/browser/root-finding.spec.ts` (`npm run test:browser`) — Playwright end-to-end and
  keyboard accessibility checks.
