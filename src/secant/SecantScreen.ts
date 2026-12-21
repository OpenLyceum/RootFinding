import type { ScreenOptions } from "scenerystack/sim";
import { RootFindingScreen } from "../common/RootFindingScreen.js";
import type { RootFindingPreferencesModel } from "../preferences/RootFindingPreferencesModel.js";

export class SecantScreen extends RootFindingScreen {
  public constructor(preferences: RootFindingPreferencesModel, options: ScreenOptions) {
    super("secant", preferences, options);
  }
}
