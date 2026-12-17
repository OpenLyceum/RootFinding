import { StringProperty } from "scenerystack/axon";
import { Bounds2 } from "scenerystack/dot";
import { RootFindingModel } from "../src/common/model/RootFindingModel.js";
import { TimeModel } from "../src/common/TimeModel.js";
import { StartHandle } from "../src/common/view/StartHandle.js";
import { describeDisposalLeaks } from "./helpers/memoryLeak.js";

/** Outlives every handle, as the localized name does in the sim. */
const startValueName = new StringProperty("Start value");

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
      }),
    keepAlive: () => [startValueName],
  },
]);
