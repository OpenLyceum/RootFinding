import type { TReadOnlyProperty } from "scenerystack/axon";
import { PatternStringProperty } from "scenerystack/axon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";

export class RootFindingScreenSummaryContent extends ScreenSummaryContent {
  public constructor(method: TReadOnlyProperty<string>, details: TReadOnlyProperty<string>) {
    const strings = StringManager.getInstance().getA11yStrings().screenSummary;
    super({
      playAreaContent: new PatternStringProperty(strings.playAreaStringProperty, { method }),
      controlAreaContent: strings.controlAreaStringProperty,
      currentDetailsContent: details,
      interactionHintContent: strings.interactionHintStringProperty,
    });
  }
}
