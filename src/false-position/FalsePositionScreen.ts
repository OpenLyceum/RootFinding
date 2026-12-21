import type { ScreenOptions } from "scenerystack/sim";
import { RootFindingScreen } from "../common/RootFindingScreen.js";
import type { RootFindingPreferencesModel } from "../preferences/RootFindingPreferencesModel.js";

export class FalsePositionScreen extends RootFindingScreen {
  public constructor(preferences: RootFindingPreferencesModel, options: ScreenOptions) {
    super("falsePosition", preferences, options);
  }
}
