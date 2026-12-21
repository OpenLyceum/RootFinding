import { RichText, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import { StringManager } from "../i18n/StringManager.js";
import Colors from "../RootFindingColors.js";
import RootFindingNamespace from "../RootFindingNamespace.js";

import type { RootFindingPreferencesModel } from "./RootFindingPreferencesModel.js";

export class RootFindingPreferencesNode extends VBox {
  public constructor(preferences: RootFindingPreferencesModel, tandem?: Tandem) {
    const strings = StringManager.getInstance().getPreferences();
    // The Preferences dialog is always white, so use the control-surface colors, not textColorProperty.
    const fill = Colors.controlSurfaceTextColorProperty;
    const predictFirstCheckbox = new Checkbox(
      preferences.predictFirstProperty,
      new Text(strings.predictFirstStringProperty, { font: new PhetFont(15), fill, maxWidth: 425 }),
      {
        checkboxColor: fill,
        checkboxColorBackground: Colors.controlSurfaceColorProperty,
        spacing: 8,
        ...(tandem && { tandem: tandem.createTandem("predictFirstCheckbox") }),
      },
    );
    super({
      align: "left",
      spacing: 11,
      children: [
        new RichText(strings.titleStringProperty, {
          font: new PhetFont({ size: 18, weight: "bold" }),
          fill,
          accessibleHeading: strings.titleStringProperty,
        }),
        predictFirstCheckbox,
        new RichText(strings.syntaxHeadingStringProperty, {
          font: new PhetFont({ size: 18, weight: "bold" }),
          fill,
          accessibleHeading: strings.syntaxHeadingStringProperty,
        }),
        ...[strings.operatorsStringProperty, strings.functionsStringProperty, strings.exampleStringProperty].map(
          (paragraph) =>
            new RichText(paragraph, {
              font: new PhetFont(15),
              fill,
              lineWrap: 425,
              accessibleParagraph: paragraph,
            }),
        ),
      ],
    });
  }
}

RootFindingNamespace.register("RootFindingPreferencesNode", RootFindingPreferencesNode);
