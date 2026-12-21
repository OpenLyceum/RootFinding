import type { ScreenOptions } from "scenerystack/sim";
import { RootFindingScreen } from "../common/RootFindingScreen.js";
import type { RootFindingPreferencesModel } from "../preferences/RootFindingPreferencesModel.js";

export class FixedPointIterationScreen extends RootFindingScreen {
  public constructor(preferences: RootFindingPreferencesModel, options: ScreenOptions) {
    super("fixedPoint", preferences, options);
  }
}
