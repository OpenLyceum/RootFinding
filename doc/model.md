# Root Finding — Model

Educator-facing guide to the six root-finding algorithms, preset stress cases, stopping criteria
and diagnostics. Code structure and design choices are in
[implementation-notes.md](./implementation-notes.md).

## Overview

Root Finding compares six numerical methods for solving \(f(x) = 0\) — one screen per method
(**Bisection**, **Newton's Method**, **False Position**, **Secant Method**, **Fixed-Point
Iteration** and **Brent's Method**). Every screen opens on the same cubic \(x^3 - x - 2\) so
students can compare geometric constructions, convergence rates and failure modes directly, or type
their own expressions.

**Predict, then reveal:** before taking the first step on a problem, each screen asks **"Will it
find the root?"** (`finds` vs `fails`), occupying the Step / Run / Restart row until the student
commits. Answering reveals the playback controls and displays the verdict in the status line
(judged against a full dry run of the method at the current tolerance). Selecting a preset or
applying a different problem asks again. Moving a handle or changing the tolerance asks again only
at the start of a run, and only if the outcome changed; a run in progress is never interrupted.

## Bracketing methods

- **Bisection** takes the midpoint of \([a, b]\) and keeps the half whose endpoints have
  opposite signs. For a continuous \(f\), each step halves the bracket width (linear
  convergence, order \(p = 1\)).
- **False Position** takes the \(x\)-intercept of the chord through \((a, f(a))\) and
  \((b, f(b))\) and keeps a sign change. One endpoint may move very slowly or stay nearly
  fixed (try the \(x^{10} - 1\) preset on \([0, 2]\)).
- **Brent’s Method** combines inverse quadratic interpolation and secant steps with
  bisection fallback whenever a proposed interpolation falls outside the accepted region,
  fails to halve the previous step movement, falls below tolerance, or is non-finite.
  See [Brent’s original algorithm](https://maths-people.anu.edu.au/~brent/pub/pub005.html).

## Open methods

- **Newton’s Method** iterates \(x_{n+1} = x_n - f(x_n)/f'(x_n)\). Near a simple smooth
  root it converges quadratically (\(p = 2\)). A flat tangent, repeated root, overshoot,
  or poor initial guess can cause slow convergence, failure, or a 2-cycle. The student
  may type \(f'(x)\) explicitly or leave the derivative field blank to use a central-difference
  numerical derivative (refined automatically near domain boundaries). A typed \(f'\) that
  disagrees with the numerical slope of \(f\) near \(x_0\) is flagged as a mismatch in the
  setup note, while still being used so students can investigate incorrect derivatives.
- **Secant Method** estimates the slope from the last two iterates \((x_{n-1}, f(x_{n-1}))\)
  and \((x_n, f(x_n))\). Near a simple smooth root its order of convergence is the golden
  ratio (\(\approx 1.618\)).
- **Fixed-Point Iteration** iterates \(x_{n+1} = g(x_n)\) alongside a target \(f(x) = 0\).
  A valid fixed point must satisfy both \(g(x) = x\) and \(f(x) = 0\). Nearby guesses
  converge to an attracting fixed point when \(|g'(x)| < 1\) in its neighborhood; the
  status line reports the current \(|g'(x_n)|\).

## Presets

Every screen opens on the same cubic root problem and includes cosine plus method-specific
stress cases:

| Preset | \(f(x)\) | Auxiliary (\(f'\) or \(g\)) | Starting values | Screens |
|---|---|---|---|---|
| Cubic | \(x^3 - x - 2\) | \(3x^2 - 1\) (Newton), \(\sqrt[3]{x + 2}\) (Fixed-Point) | \([1, 2]\) or \(x_0 = 1.5\) | All six |
| Cosine | \(\cos(x) - x\) | \(-\sin(x) - 1\) (Newton), \(\cos(x)\) (Fixed-Point) | \([0, 1]\) or \(x_0 = 0.5\) | All six |
| Exponential | \(e^x - 10\) | — | \([0, 4]\) | Bisection, False Position, Secant, Brent |
| Nearly fixed endpoint (`stall`) | \(x^{10} - 1\) | — | \([0, 2]\) | False Position |
| Repeated root | \((x - 1)^2\) | \(2(x - 1)\) | \(x_0 = 2\) | Newton |
| 2-cycle (`newtonCycle`) | \(x^3 - 2x + 2\) | \(3x^2 - 2\) | \(x_0 = 0\) | Newton |
| Overshoot | \(\operatorname{atan}(x)\) | \(1/(1 + x^2)\) | \(x_0 = 1.5\) | Newton |
| Near-flat tangent (`nearFlat`) | \(x^3 - x - 2\) | \(3x^2 - 1\) | \(x_0 = 0.6\) | Newton |
| Neutral 2-cycle (`fixedCycle`) | \(2x - 2\) | \(2 - x\) (\(|g'| = 1\)) | \(x_0 = 0\) | Fixed-Point |
| Repelling map (`fixedDiverge`) | \(x^3 - x - 2\) | \(x^3 - 2\) (\(|g'| > 1\)) | \(x_0 = 1.55\) | Fixed-Point |

## Stopping, tolerance, and diagnostics

- **Tolerance:** Students choose \(\varepsilon \in \{10^{-3}, 10^{-6}, 10^{-10}\}\)
  (default \(10^{-6}\)). Changing tolerance immediately replays the current run to the
  same iteration count under the new threshold so a converged run can continue to a
  tighter tolerance.
- **Convergence:** An exact zero (\(f(x) = 0\), and \(g(x) = x\) for Fixed-Point) stops
  immediately with status `exact`. Approximate convergence (`converged`) requires
  \(|f(x)| \le \varepsilon\) and a small enough change: the bracket width for Bisection and Brent,
  or the step \(|x_n - x_{n-1}| \le \varepsilon\) for the open methods. False Position also uses
  the step, because one endpoint of its bracket usually stays put and the width never shrinks to
  zero. Fixed-Point also requires \(|g(x) - x| \le \varepsilon\).
- **Limit of double precision:** When \(f\) is steep, rounding can keep \(|f(x)|\) above
  \(\varepsilon\) at the closest representable estimate. If the estimate can no longer improve and
  \(f\) changes sign around it while shrinking toward it, the run stops as `precision`, which counts
  as finding the root. A pole or a jump does not pass this test.
- **Other stop conditions:** Runs stop after 100 iterations (`limit`), or earlier on an
  invalid starting bracket (`invalidBracket`), non-finite evaluation (`undefined`),
  zero tangent/secant slope (`zeroSlope`), repeated estimate (`stagnation`), detected
  2-cycle (`cycle`), or a fixed point with \(g(x) = x\) that does not solve \(f(x) = 0\)
  (`inconsistent`).
- **Convergence order and error plot:** The history table estimates the empirical order of
  convergence from three successive step or bracket sizes,
  \(p \approx \frac{\log(s_j / s_{j-1})}{\log(s_{j-1} / s_{j-2})}\).
  Bisection uses the bracket width; False Position uses the step, which gives the expected
  \(p \approx 1\). Brent’s Method shows “—”, because it mixes methods and has no steady order.
  Toggling **Error plot** replaces the table with \(\log_{10}|f(x_k)|\) versus iteration
  \(k\) alongside a dashed horizontal line at the selected tolerance.
- **Interactive exploration:** Starting values can be dragged directly along the graph's
  \(x\)-axis, replaying the current number of iterations live. **Trail** (enabled by
  default) marks and numbers earlier estimates along the \(x\)-axis. Autoplay offers
  Slow (\(\tfrac{1}{3}\times\)), Normal (\(1\times\), 0.9 s per step), and Fast (\(3\times\))
  speeds.

## Simplifications and assumptions

- All calculations use IEEE 754 double-precision floating-point arithmetic.
- A sign change across \([a, b]\) guarantees a root only when \(f\) is continuous on the
  interval; discontinuities can still satisfy the endpoint sign test.
- Expressions are bounded to 160 characters and starting values to \(|x| \le 10^6\).
- `log` and `ln` both mean the natural logarithm. Decimals are written with a point.

## References

- Richard P. Brent, *Algorithms for Minimization without Derivatives* (Prentice-Hall, 1973), Ch. 4:
  *An Algorithm with Guaranteed Convergence for Finding a Zero of a Function*
  (<https://maths-people.anu.edu.au/~brent/pub/pub005.html>).
- Standard root-finding methods (Bisection, False Position, Newton, Secant, Fixed-Point) as in
  Richard L. Burden & J. Douglas Faires, *Numerical Analysis*, Ch. 2.
