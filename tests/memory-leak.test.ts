import { BooleanProperty, StringProperty } from "scenerystack/axon";
import { Bounds2 } from "scenerystack/dot";
import { Prediction } from "../src/common/model/Prediction.js";
import { RootFindingModel } from "../src/common/model/RootFindingModel.js";
import { TimeModel } from "../src/common/TimeModel.js";
import { StartHandle } from "../src/common/view/StartHandle.js";
import { describeDisposalLeaks } from "./helpers/memoryLeak.js";

/** Outlives every handle / prediction, as scene and localized Properties do in the sim. */
const startValueName = new StringProperty("Start value");
const predictionRearmProperty = new BooleanProperty(false);

describeDisposalLeaks([
  { name: "TimeModel", create: () => new TimeModel(), idempotentDispose: true },
  { name: "RootFindingModel", create: () => new RootFindingModel("bisection") },
  {
    name: "StartHandle",
    create: () =>
      new StartHandle(new Bounds2(0, 0, 400, 300), {
        symbol: "x₀",
        accessibleName: startValueName,
        limits: () => [-10, 10],
        move: () => undefined,
        format: (x) => `${x}`,
        hold: () => undefined,
        frame: () => undefined,
      }),
    keepAlive: () => [startValueName],
  },
  {
    name: "Prediction",
    create: () => new Prediction(() => "converges", [predictionRearmProperty]),
    keepAlive: () => [predictionRearmProperty],
  },
]);
