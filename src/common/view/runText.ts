import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import { numericalDerivative } from "../model/problems.js";
import type { RootFindingModel } from "../model/RootFindingModel.js";
import { formatNumber } from "./numberFormat.js";

/** The verdict on the student's prediction and what the run does, or "" before they commit. */
export function createFeedbackProperty(model: RootFindingModel): TReadOnlyProperty<string> {
  const s = StringManager.getInstance().getSolverStrings();
  const { prediction } = model;
  return new DerivedProperty(
    [
      prediction.verdictProperty,
      s.predictRightStringProperty,
      s.predictWrongStringProperty,
      s.findsAnswerStringProperty,
      s.failsAnswerStringProperty,
    ],
    (verdict, right, wrong, finds, fails) => {
      const answer = prediction.answeredAs;
      return verdict === null || answer === null
        ? ""
        : `${verdict === "right" ? right : wrong} ${answer === "finds" ? finds : fails}`;
    },
  );
}

/** |g′(x)| at the latest estimate. Fixed-point iteration converges near a fixed point x* when |g′(x*)| < 1. */
export function mapSlopeText(model: RootFindingModel): string {
  const { history, problem } = model.runProperty.value;
  const latest = history.at(-1);
  if (model.method !== "fixedPoint" || !latest || !problem.auxiliary) {
    return "";
  }
  const slope = Math.abs(numericalDerivative(problem.auxiliary)(latest.estimate.x));
  return StringUtils.fillIn(StringManager.getInstance().getSolverStrings().mapSlopeStringProperty.value, {
    value: formatNumber(slope),
  });
}
