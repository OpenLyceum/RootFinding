# Implementation notes — Root Finding

Developer-facing architecture notes for `root-finding`.

## Architecture

Each of the six screens instantiates `RootFindingModel` with its method identifier and
renders the shared `RootFindingScreenView` with independent state:

- Screen wrappers: `src/bisection/BisectionScreen.ts`, `src/newton/NewtonsMethodScreen.ts`,
  `src/false-position/FalsePositionScreen.ts`, `src/secant/SecantScreen.ts`,
  `src/fixed-point/FixedPointIterationScreen.ts`, and `src/brent/BrentsMethodScreen.ts`
  (all extend `src/common/RootFindingScreen.ts`).
- Entry point: `src/main.ts` imports `./brand.js` first (`main → brand → splash → assert → init`),
  registers all six screens, and opens Bisection by default while deferring to Joist when
  `initialScreen` or `screens` is supplied in the URL.
- Theme, constants, and strings: `src/RootFindingColors.ts`, `src/RootFindingConstants.ts`,
  `src/RootFindingNamespace.ts`, and `src/i18n/StringManager.ts` (English, Spanish, French).

### Shared modules (`src/common/`)

| File | Responsibility |
|---|---|
| `src/common/model/expressions.ts` | Bounded single-variable tokenizer and recursive-descent closure compiler |
| `src/common/model/problems.ts` | Preset catalog (`presetsFor`, `presetInputs`), input validation (`validateInputs`), `numericalDerivative`, and Newton \(f'\) mismatch check |
| `src/common/model/solver.ts` | `RootSolver` state machine for all six methods, Brent fallback tracking, 2-cycle/stagnation/inconsistency detection, and `Iteration` records |
| `src/common/model/RootFindingModel.ts` | Draft vs. applied inputs, presets, tolerance Property, trail toggle, playback clock (`TimeModel`), and `moveStart` / `replay` |
| `src/common/TimeModel.ts` | Play/pause clock configured with Slow (`1/3`), Normal (`1`), and Fast (`3`) speed multipliers |
| `src/common/view/RootFindingScreenView.ts` | Responsive landscape/portrait layout (`1024 × 728`), setup panel, playback panel, history table / error plot, and live screen summary details |
| `src/common/view/IterationGraph.ts` | Function / cobweb plot, curve sampling (`GRAPH_SAMPLES = 320`), axis ticks, and `StartHandle` wiring |
| `src/common/view/StepGraphOverlay.ts` | Bracket shading, method-specific geometric constructions, and numbered x-axis trail markers |
| `src/common/view/GraphViewport.ts` | Auto-zoom and manual axis bounds management (`minX`, `maxX`, `minY`, `maxY`) |
| `src/common/view/StartHandle.ts` | Pointer- and keyboard-draggable starting-value handle on the x-axis with dynamic snapping and live readout |
| `src/common/view/StepExplanation.ts` | Localized prose explanation of the latest iteration and any rejected Brent interpolation |
| `src/common/view/RootFindingScreenSummaryContent.ts` | Shared `ScreenSummaryContent` subclass for all six screens |
| `src/common/view/RootFindingKeyboardHelpContent.ts` | Shared `TwoColumnKeyboardHelpContent` (basic actions, Enter to apply, Left/Right + Shift handle movement, combo boxes) |
| `src/common/RootFindingPanel.ts`, `RootFindingButtonOptions.ts`, `RootFindingScreenIcons.ts` | Shared panel wrapper, flat button/combo-box options, and screen icons |

## Expression evaluator and solver details

- `src/common/model/expressions.ts` supports decimal and scientific numbers, `x`, `pi`, `e`,
  parentheses, `+`, `−`, `*`, `/`, `^`, and the functions `abs`, `sqrt`, `cbrt`, `exp`,
  `log`, `sin`, `cos`, `tan`, and `atan`. It compiles arithmetic closures directly from
  tokens with input length bounded to 160 characters; both the solver and graph sampler
  use the compiled closures. Syntax or number errors leave the applied problem and
  history intact.
- `numericalDerivative` in `src/common/model/problems.ts` uses a central difference starting
  at `DERIVATIVE_STEP * max(1, |x|)` (`1e-6`), halving up to `DERIVATIVE_REFINEMENTS = 24`
  times near domain boundaries and applying an extra `h / 8` refinement when the initial
  stencil fails.
- `RootSolver` accepts `tolerance` in its constructor (default `TOLERANCE = 1e-6`). Changing
  `toleranceProperty` or dragging a starting handle via `model.moveStart()` resets the
  solver and replays up to `stepsTaken()` iterations so the student immediately sees the
  effect while preserving the selected playback speed.
- Iteration records retain their input bracket, previous bracket, Newton tangent slope,
  and any rejected Brent proposal (`fallback`), so `StepGraphOverlay` and `StepExplanation`
  render from the same data.

## Viewport, history, and preferences

- `GraphViewport` auto-zooms to frame the retained bracket or latest open-method
  construction; in manual mode the axis ranges remain fixed across iterations. Values
  outside `GRAPH_LIMIT` (`1e12`) stay accessible in the iteration history.
- The history panel paginates `HISTORY_ROWS = 5` rows per page, computes empirical order
  via `orderAt()`, and swaps with an inline `errorPlot` (\(\log_{10}|f(x_k)|\) vs. \(k\),
  with a dashed tolerance reference line) controlled by a checkbox.
- Preferences (`src/preferences/RootFindingPreferencesModel.ts`,
  `src/preferences/RootFindingPreferencesNode.ts`,
  `src/preferences/rootFindingQueryParameters.ts`): Preferences → Simulation displays
  localized expression-syntax help; no editable simulation preferences or custom query
  parameters are currently defined.

## Accessibility

- **Screen summary:** `RootFindingScreenSummaryContent` receives the method description
  and a live `DerivedProperty` announcing the active formula, status, latest estimate/residual,
  and active bracket. Per-screen `a11y.<method>.screenSummary` strings and shared `a11y.common` strings live in `src/i18n/strings_en.json`, `src/i18n/strings_es.json`, and `src/i18n/strings_fr.json`.
- **PDOM order:** `RootFindingScreenView` wraps `[this.controls, this.graph, this.history, this.resetAll, menuLayer]`
  in a child `Node` with `pdomOrder` (never setting `pdomOrder` on `ScreenView`).
- **Keyboard dragging and help:** `StartHandle` attaches both a `DragListener` and a
  `KeyboardDragListener` (`leftRight`, `dragDelta: 5`, `shiftDragDelta: 1`), clamping two
  seeds so brackets never invert. `RootFindingKeyboardHelpContent` documents Enter to apply,
  arrow/AD keys (with Shift for fine steps) to move starting values, and combo boxes.

## Disposal

- `RootFindingModel.dispose()` disposes all owned Properties and its composed `TimeModel`.
- `StartHandle.dispose()` removes and disposes its pointer and keyboard drag listeners
  (`StartHandle` is noted under Compliance carve-outs in `AGENTS.md`).

## Testing and tooling

Requires Node `>=26`, TypeScript 7, Biome, Knip, and dependency-cruiser.

- `tests/common/model/solver.test.ts` — unit tests for all six methods, presets, tolerances,
  numerical derivatives, mismatch warnings, and stopping conditions.
- `tests/common/model/playback.test.ts` — playback speeds, replay on tolerance/handle change,
  and reset behavior.
- `tests/TimeModel.test.ts` — clock unit tests.
- `tests/memory-leak.test.ts` — `describeDisposalLeaks` for `TimeModel` and `RootFindingModel`.
- `tests/browser/root-finding.spec.ts` — Playwright end-to-end and keyboard accessibility tests.
- `tests/soak/headless.soak.ts` and `tests/soak/browser.spec.ts` — headless and browser memory soaks.
- `tests/fuzz/fuzz.spec.ts` — Playwright pointer and keyboard fuzz smoke test.
- `tests/architecture.node-test.ts` and `tests/biome-plugins.node-test.ts` — architecture and lint-plugin self-tests.
