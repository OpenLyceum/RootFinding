import type { TReadOnlyProperty } from "scenerystack/axon";
import { PatternStringProperty } from "scenerystack/axon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { Method } from "../model/problems.js";

export class RootFindingScreenSummaryContent extends ScreenSummaryContent {
  public constructor(methodKey: Method, method: TReadOnlyProperty<string>, details: TReadOnlyProperty<string>) {
    const strings = StringManager.getInstance().getA11yStrings()[methodKey].screenSummary;
    super({
      playAreaContent: new PatternStringProperty(strings.playAreaStringProperty, { method }),
      controlAreaContent: strings.controlAreaStringProperty,
      currentDetailsContent: details,
      interactionHintContent: strings.interactionHintStringProperty,
    });
  }
}
