/**
 * RootFindingPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in rootFindingQueryParameters.
 *
 * The sim's one preference is whether each screen asks for a prediction before
 * Step and Run open. The tab also shows expression syntax help.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import RootFindingNamespace from "../RootFindingNamespace.js";
import rootFindingQueryParameters from "./rootFindingQueryParameters.js";

export class RootFindingPreferencesModel {
  /** Whether each screen asks "Will it find the root?" before the first step. */
  public readonly predictFirstProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.predictFirstProperty = new BooleanProperty(
      rootFindingQueryParameters.predictFirst,
      tandem ? { tandem: tandem.createTandem("predictFirstProperty") } : undefined,
    );
  }

  public reset(): void {
    this.predictFirstProperty.reset();
  }
}

RootFindingNamespace.register("RootFindingPreferencesModel", RootFindingPreferencesModel);
