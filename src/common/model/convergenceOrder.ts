import type { Method } from "./problems.js";
import type { Iteration } from "./solver.js";

/**
 * Estimated order of convergence at row j from three successive step sizes:
 * p ≈ log(sⱼ / sⱼ₋₁) / log(sⱼ₋₁ / sⱼ₋₂). Bisection gives 1, the secant ≈ 1.6, Newton 2.
 *
 * False Position is measured by the movement of its estimate, because its bracket width tends to a
 * nonzero value. Brent mixes methods and its bracket shrinks in jumps, so it has no steady order.
 */
export function convergenceOrder(method: Method, history: readonly Iteration[], j: number): number | null {
  if (method === "brent") {
    return null;
  }
  const [s0, s1, s2] = [j - 2, j - 1, j].map((k) => {
    const row = history[k];
    return method === "falsePosition" ? row?.movement : row?.size;
  });
  // Equal steps mean the run is not closing in, so there is no order to report.
  if (!(s0 && s1 && s2) || s1 === s2) {
    return null;
  }
  const denominator = Math.log(s1 / s0);
  const order = Math.log(s2 / s1) / denominator;
  return Number.isFinite(order) && Math.abs(denominator) > 1e-9 ? order : null;
}
