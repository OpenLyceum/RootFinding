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

  it("asks again for every newly applied problem, and not before Apply", () => {
    const model = new RootFindingModel("newton");
    model.predict("finds");
    model.edit("function", "atan(x)");
    model.edit("auxiliary", "1/(1+x^2)");
    model.edit("first", "1.5");
    // The verdict still describes the applied cubic.
    expect(model.prediction.verdictProperty.value).toBe("right");
    expect(model.apply()).toBe(true);
    expect(model.prediction.revealedProperty.value).toBe(false);
    model.predict("fails");
    expect(model.prediction.verdictProperty.value).toBe("right");
    model.edit("first", "1.2");
    model.apply();
    expect(model.prediction.revealedProperty.value).toBe(false);
    // Applying the same problem again keeps the answer.
    model.predict("finds");
    model.apply();
    expect(model.prediction.verdictProperty.value).toBe("right");
    model.dispose();
  });

  it("takes no prediction while edits are pending", () => {
    const model = new RootFindingModel("newton");
    model.edit("first", "9");
    model.predict("finds");
    expect(model.prediction.revealedProperty.value).toBe(false);
    model.apply();
    model.predict("finds");
    expect(model.prediction.revealedProperty.value).toBe(true);
    model.dispose();
  });

  it("asks again before the first step when a handle move changes the outcome", () => {
    const model = new RootFindingModel("newton");
    model.presetProperty.value = "overshoot";
    model.moveStart("first", 1.3);
    model.predict("finds");
    model.moveStart("first", 1.35);
    expect(model.prediction.verdictProperty.value).toBe("right");
    model.moveStart("first", 1.45);
    expect(model.prediction.revealedProperty.value).toBe(false);
    model.dispose();
  });

  it("does not interrupt a run in progress, but drops a stale verdict on Restart", () => {
    const model = new RootFindingModel("newton");
    model.presetProperty.value = "overshoot";
    model.moveStart("first", 1.3);
    model.predict("finds");
    model.stepOnce();
    model.stepOnce();
    model.moveStart("first", 1.45);
    expect(model.prediction.revealedProperty.value).toBe(true);
    expect(model.runProperty.value.history).toHaveLength(2);
    model.restart();
    expect(model.prediction.revealedProperty.value).toBe(false);
    model.dispose();
  });

  it("counts False Position's exponential example as found", () => {
    const model = new RootFindingModel("falsePosition");
    model.presetProperty.value = "exponential";
    expect(model.outcome).toBe("finds");
    model.dispose();
  });

  it("keeps an input error when a handle moves another field", () => {
    const model = new RootFindingModel("bisection");
    model.edit("function", "sin(");
    model.apply();
    model.moveStart("first", 0.9);
    expect(model.invalidFieldProperty.value).toBe("function");
    model.edit("function", "x^3 - x - 2");
    model.edit("first", "1,5");
    model.apply();
    expect(model.invalidFieldProperty.value).toBe("first");
    model.moveStart("first", 0.8);
    expect(model.invalidFieldProperty.value).toBeNull();
    model.dispose();
  });
});
