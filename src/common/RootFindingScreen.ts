import { Screen, type ScreenOptions } from "scenerystack/sim";
import { StringManager } from "../i18n/StringManager.js";
import type { RootFindingPreferencesModel } from "../preferences/RootFindingPreferencesModel.js";
import rootFindingQueryParameters from "../preferences/rootFindingQueryParameters.js";
import type { Method } from "./model/problems.js";
import { RootFindingModel } from "./model/RootFindingModel.js";
import { createMethodIcon } from "./RootFindingScreenIcons.js";
import { RootFindingKeyboardHelpContent } from "./view/RootFindingKeyboardHelpContent.js";
import { RootFindingScreenView } from "./view/RootFindingScreenView.js";

export class RootFindingScreen extends Screen<RootFindingModel, RootFindingScreenView> {
  public constructor(method: Method, preferences: RootFindingPreferencesModel, options: ScreenOptions) {
    super(
      () => new RootFindingModel(method, rootFindingQueryParameters.tolerance),
      (model) => {
        this.activeProperty.lazyLink((active) => {
          if (!active) {
            model.pause();
          }
        });
        return new RootFindingScreenView(
          model,
          StringManager.getInstance().getScreenNames()[`${method}StringProperty`],
          preferences,
        );
      },
      {
        ...options,
        createKeyboardHelpNode: () => new RootFindingKeyboardHelpContent(),
        homeScreenIcon: createMethodIcon(method),
        navigationBarIcon: createMethodIcon(method),
      },
    );
  }
}
