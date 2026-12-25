import { describe, expect, it } from "vitest";
import { convergenceOrder } from "../../../src/common/model/convergenceOrder.js";
import {
  type Inputs,
  type Method,
  type Preset,
  presetInputs,
  presetsFor,
  validateInputs,
} from "../../../src/common/model/problems.js";
import { type Iteration, RootSolver } from "../../../src/common/model/solver.js";
import { TOLERANCES } from "../../../src/RootFindingConstants.js";

function solve(method: Method, inputs: Inputs, tolerance: number): { solver: RootSolver; rows: Iteration[] } {
  const result = validateInputs(method, inputs);
  if (!("problem" in result)) {
    throw new Error("Test inputs are invalid");
  }
  const solver = new RootSolver(method, result.problem, tolerance);
  const rows: Iteration[] = [];
  for (let row = solver.advance(); row; row = solver.advance()) {
    rows.push(row);
  }
  return { solver, rows };
}

const custom = (fn: string, first: string, second: string, auxiliary = ""): Inputs => ({
  function: fn,
  auxiliary,
  first,
  second,
});

describe("False Position convergence", () => {
  const converging: [string, Inputs, number][] = [
    ["cubic", presetInputs("falsePosition", "cubic"), 1.5213797068],
    ["cosine", presetInputs("falsePosition", "cosine"), 0.7390851332],
    ["exponential", presetInputs("falsePosition", "exponential"), Math.LN10],
    ["x^2 - 2", custom("x^2 - 2", "0", "2"), Math.SQRT2],
    ["x^3 - 2", custom("x^3 - 2", "1", "2"), Math.cbrt(2)],
  ];

  it.each(converging)("finds the root of %s in more steps for a tighter tolerance", (_name, inputs, root) => {
    const counts = TOLERANCES.map((tolerance) => {
      const { solver, rows } = solve("falsePosition", inputs, tolerance);
      expect(solver.status).toBe("converged");
      expect(Math.abs(rows.at(-1)?.estimate.y ?? Infinity)).toBeLessThanOrEqual(tolerance);
      expect(Math.abs((rows.at(-1)?.estimate.x ?? Infinity) - root)).toBeLessThan(10 * tolerance);
      return rows.length;
    });
    expect(counts[0]).toBeLessThan(counts[1] ?? 0);
    expect(counts[1]).toBeLessThan(counts[2] ?? 0);
  });

  it.each(TOLERANCES)("still stalls on x^10 - 1 at tolerance %d", (tolerance) => {
    expect(solve("falsePosition", presetInputs("falsePosition", "stall"), tolerance).solver.status).toBe("limit");
  });

  it("covers every False Position example", () => {
    expect(presetsFor("falsePosition")).toEqual(["cubic", "cosine", "exponential", "stall"] satisfies Preset[]);
  });
});

describe("limit of double precision", () => {
  const steep = "1000000*(x^2 - 2)";

  it.each([
    ["bisection", custom(steep, "1", "2")],
    ["brent", custom(steep, "1", "2")],
    ["falsePosition", custom(steep, "1", "2")],
    ["secant", custom(steep, "1", "2")],
    ["newton", custom(steep, "1.5", "", "2000000*x")],
  ] as const)("counts the closest possible estimate as found with %s", (method, inputs) => {
    const { solver, rows } = solve(method, inputs, 1e-10);
    expect(solver.status).toBe("precision");
    expect(rows.at(-1)?.estimate.x).toBeCloseTo(Math.SQRT2, 14);
  });

  it.each([
    ["a pole", "1/(x - 0.3)"],
    ["a jump", "abs(x - 0.3)/(x - 0.3)"],
  ])("still fails at %s", (_name, fn) => {
    expect(["stagnation", "undefined"]).toContain(solve("bisection", custom(fn, "0", "1"), 1e-6).solver.status);
  });
});

describe("order of convergence", () => {
  const lastOrders = (method: Method, preset: Preset, count: number): (number | null)[] => {
    const { rows } = solve(method, presetInputs(method, preset), 1e-10);
    return rows.map((_, j) => convergenceOrder(method, rows, j)).slice(-count);
  };

  it.each(["cubic", "cosine", "exponential"] as const)("is 1 for False Position on %s", (preset) => {
    for (const order of lastOrders("falsePosition", preset, 4)) {
      expect(order).toBeCloseTo(1, 1);
    }
  });

  it("matches theory for the other methods and is left out for Brent", () => {
    expect(lastOrders("bisection", "cubic", 1)[0]).toBeCloseTo(1, 6);
    expect(lastOrders("fixedPoint", "cosine", 1)[0]).toBeCloseTo(1, 1);
    expect(lastOrders("newton", "repeated", 1)[0]).toBeCloseTo(1, 1);
    expect(Math.abs((lastOrders("newton", "nearFlat", 1)[0] ?? 0) - 2)).toBeLessThan(0.3);
    expect(Math.abs((lastOrders("secant", "cubic", 1)[0] ?? 0) - 1.618)).toBeLessThan(0.3);
    expect(lastOrders("brent", "cubic", 5).every((order) => order === null)).toBe(true);
  });
});
