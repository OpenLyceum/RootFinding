import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { RootFindingModel } from "../../../src/common/model/RootFindingModel.js";
import { SECONDS_PER_STEP } from "../../../src/RootFindingConstants.js";

const status = (model: RootFindingModel): string => model.runProperty.value.status;

function stepsTaken(model: RootFindingModel): number {
  return model.runProperty.value.history.filter((row) => row.kind !== "initial").length;
}

describe("tolerance", () => {
  it("replays the run to the same step, so a tighter tolerance lets it continue", () => {
    const model = new RootFindingModel("bisection");
    try {
      model.toleranceProperty.value = 1e-3;
      while (status(model) === "ready" || status(model) === "working") {
        model.stepOnce();
      }
      expect(status(model)).toBe("converged");
      const loose = stepsTaken(model);
      model.toleranceProperty.value = 1e-10;
      expect(stepsTaken(model)).toBe(loose);
      expect(status(model)).toBe("working");
      while (status(model) === "working") {
        model.stepOnce();
      }
      expect(status(model)).toBe("converged");
      expect(stepsTaken(model)).toBeGreaterThan(loose + 15);
      expect(Math.abs(model.runProperty.value.history.at(-1)?.estimate.y ?? 1)).toBeLessThanOrEqual(1e-10);
    } finally {
      model.dispose();
    }
  });
});

describe("speed", () => {
  it("scales Run's pace and survives Restart, but not Reset All", () => {
    const model = new RootFindingModel("newton");
    try {
      model.timer.timeSpeedProperty.value = TimeSpeed.FAST;
      model.timer.isPlayingProperty.value = true;
      // At triple speed, a third of the normal interval is enough for a step.
      model.step(SECONDS_PER_STEP / 3 + 1e-9);
      expect(stepsTaken(model)).toBe(1);
      model.restart();
      expect(model.timer.timeSpeedProperty.value).toBe(TimeSpeed.FAST);
      expect(model.timer.isPlayingProperty.value).toBe(false);
      model.toleranceProperty.value = 1e-10;
      model.showTrailProperty.value = false;
      model.reset();
      expect(model.timer.timeSpeedProperty.value).toBe(TimeSpeed.NORMAL);
      expect(model.toleranceProperty.value).toBe(1e-6);
      expect(model.showTrailProperty.value).toBe(true);
    } finally {
      model.dispose();
    }
  });
});
