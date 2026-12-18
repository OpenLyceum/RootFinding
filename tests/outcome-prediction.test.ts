import { describe, expect, it } from "vitest";
import { RootFindingModel } from "../src/common/model/RootFindingModel.js";

describe("Root Finding outcome prediction", () => {
  it("runs the method to its end to judge the prediction, and asks again for a new example", () => {
    const model = new RootFindingModel("newton");
    expect(model.outcome).toBe("finds");
    model.prediction.commit("fails");
    expect(model.prediction.verdictProperty.value).toBe("wrong");
    // Judging the prediction must not advance the student's own run.
    expect(model.runProperty.value.status).toBe("ready");
    model.presetProperty.value = "newtonCycle";
    expect(model.prediction.revealedProperty.value).toBe(false);
    expect(model.outcome).toBe("fails");
    model.dispose();
  });
});
