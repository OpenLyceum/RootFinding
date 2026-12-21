import { describe, expect, it } from "vitest";
import { RootFindingModel } from "../src/common/model/RootFindingModel.js";
import { RootFindingPreferencesModel } from "../src/preferences/RootFindingPreferencesModel.js";
import rootFindingQueryParameters, {
  hasScreenSelectionQueryParameter,
} from "../src/preferences/rootFindingQueryParameters.js";
import { TOLERANCE, TOLERANCES } from "../src/RootFindingConstants.js";

describe("query parameters and preferences", () => {
  it("defaults to predicting first at the default tolerance, with no screen selection", () => {
    expect(rootFindingQueryParameters.predictFirst).toBe(true);
    expect(rootFindingQueryParameters.tolerance).toBe(TOLERANCE);
    expect(TOLERANCES).toContain(rootFindingQueryParameters.tolerance);
    expect(hasScreenSelectionQueryParameter).toBe(false);
  });

  it("initializes predictFirstProperty from the query parameter and resets to it", () => {
    const preferences = new RootFindingPreferencesModel();
    expect(preferences.predictFirstProperty.value).toBe(rootFindingQueryParameters.predictFirst);
    preferences.predictFirstProperty.value = false;
    preferences.reset();
    expect(preferences.predictFirstProperty.value).toBe(true);
  });

  it("starts at the requested tolerance and Reset All returns to it", () => {
    const model = new RootFindingModel("bisection", 1e-10);
    expect(model.toleranceProperty.value).toBe(1e-10);
    model.toleranceProperty.value = 1e-3;
    model.reset();
    expect(model.toleranceProperty.value).toBe(1e-10);
    model.dispose();
  });
});
