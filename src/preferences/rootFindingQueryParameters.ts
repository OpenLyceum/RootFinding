/**
 * rootFindingQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in RootFindingPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?tolerance=1e-10&predictFirst=false` to the sim URL.
 */

import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import { TOLERANCE, TOLERANCES } from "../RootFindingConstants.js";
import RootFindingNamespace from "../RootFindingNamespace.js";

const rootFindingQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether each screen asks "Will it find the root?" before the first step.
   * On by default: committing to a guess before Step and Run open is what makes
   * a diverging Newton run or a stalled False Position run surprising. Turn it
   * off for a lecture demo or a quick comparison of methods, where the
   * instructor wants to step straight away. Also a preference (Preferences →
   * Simulation).
   */
  predictFirst: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },

  /**
   * The convergence tolerance every screen starts with (and returns to on
   * Reset All): 0.001, 1e-6 or 1e-10, the same choices as the Tolerance menu.
   * A loose 0.001 keeps runs short for a first look at a method; 1e-10 makes
   * the difference between linear and quadratic convergence obvious in the
   * step count and the error plot.
   */
  tolerance: {
    type: "number",
    defaultValue: TOLERANCE,
    validValues: TOLERANCES,
    public: true,
  },
});

RootFindingNamespace.register("rootFindingQueryParameters", rootFindingQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

/** True when the URL supplies Joist's `initialScreen` or `screens`, so Joist owns screen selection. */
export const hasScreenSelectionQueryParameter =
  QueryStringMachine.containsKey("initialScreen") || QueryStringMachine.containsKey("screens");

export default rootFindingQueryParameters;
