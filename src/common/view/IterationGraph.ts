import { Multilink } from "scenerystack/axon";
import { Bounds2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Node, Path, Rectangle, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";
import Colors from "../../RootFindingColors.js";
import {
  GRAPH_HEIGHT,
  GRAPH_INSET_BOTTOM,
  GRAPH_INSET_LEFT,
  GRAPH_PAD,
  GRAPH_SAMPLES,
  GRAPH_WIDTH,
} from "../../RootFindingConstants.js";
import type { Problem } from "../model/problems.js";
import { isBracketed, usesAuxiliary } from "../model/problems.js";
import type { RootFindingModel } from "../model/RootFindingModel.js";
import type { GraphBounds, GraphViewport } from "./GraphViewport.js";
import { axisLabels, formatNumber } from "./numberFormat.js";
import { StartHandle } from "./StartHandle.js";
import { StepGraphOverlay } from "./StepGraphOverlay.js";

const plot = new Bounds2(GRAPH_INSET_LEFT, GRAPH_PAD, GRAPH_WIDTH - GRAPH_PAD, GRAPH_HEIGHT - GRAPH_INSET_BOTTOM);
const TICKS = 5;

function sampleCurve(
  functionToPlot: Problem["auxiliary"],
  bounds: GraphBounds,
  xView: (x: number) => number,
  yView: (y: number) => number,
): Shape {
  const { minX, maxX, minY, maxY } = bounds;
  const ySpan = maxY - minY;
  const curveShape = new Shape();
  let previous: number | null = null;
  for (let i = 0; functionToPlot && i <= GRAPH_SAMPLES; i++) {
    const x = minX + ((maxX - minX) * i) / GRAPH_SAMPLES;
    const y = functionToPlot(x);
    if (!Number.isFinite(y) || Math.abs((y - minY) / ySpan) > 24) {
      previous = null;
      continue;
    }
    if (previous === null || Math.abs(y - previous) / ySpan > 1.5) {
      curveShape.moveTo(xView(x), yView(y));
    } else {
      curveShape.lineTo(xView(x), yView(y));
    }
    previous = y;
  }
  return curveShape;
}

function limitProjected(fraction: number): number {
  return Math.max(-30, Math.min(31, fraction));
}

export function createIterationGraph(model: RootFindingModel, viewport: GraphViewport): Node {
  const fixed = model.method === "fixedPoint";
  const fill = new Rectangle(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT, {
    cornerRadius: 8,
    fill: Colors.graphBackgroundColorProperty,
    stroke: Colors.panelBorderColorProperty,
  });
  const overlay = new StepGraphOverlay(plot);
  const grid = new Path(null, { stroke: Colors.graphGridColorProperty });
  const axes = new Path(null, { stroke: Colors.graphAxisColorProperty, lineWidth: 1.25 });
  const curve = new Path(null, { stroke: Colors.functionCurveColorProperty, lineWidth: 2.75 });
  const reference = new Path(null, { stroke: Colors.graphAxisColorProperty, lineDash: [5, 4], lineWidth: 1.4 });
  const ticks = Array.from(
    { length: TICKS * 2 },
    () =>
      new Text("", {
        font: new PhetFont(12),
        fill: Colors.mutedColorProperty,
        maxWidth: GRAPH_INSET_LEFT - GRAPH_PAD,
      }),
  );
  const createNote = () =>
    new Text("", { font: new PhetFont(12), fill: Colors.mutedColorProperty, maxWidth: GRAPH_WIDTH / 2 });
  const xNote = createNote();
  const yNote = createNote();
  const xName = new Text("x", {
    right: GRAPH_WIDTH - 8,
    top: GRAPH_HEIGHT - 16,
    font: new PhetFont(13),
    fill: Colors.textColorProperty,
  });
  const yName = new Text(fixed ? "g(x)     ·     y = x" : "f(x)", {
    left: GRAPH_INSET_LEFT,
    top: 2,
    font: new PhetFont(13),
    fill: Colors.functionCurveColorProperty,
  });
  const plotLayer = new Node({
    clipArea: Shape.bounds(plot),
    children: [overlay.regionLayer, grid, axes, reference, curve, overlay.constructionLayer],
  });
  const graph = new Node({
    children: [fill, plotLayer, ...ticks, xName, yName, xNote, yNote],
  });
  // Drag the starting values straight on the graph. With two seeds, the
  // handles keep their order so a bracket never turns inside out.
  const bracketed = isBracketed(model.method);
  const labels = StringManager.getInstance().getSolverStrings();
  const firstName = bracketed ? labels.leftStringProperty : labels.startStringProperty;
  const secondName = bracketed ? labels.rightStringProperty : labels.secondStringProperty;
  const gap = () => (viewport.boundsProperty.value.maxX - viewport.boundsProperty.value.minX) / 200;
  const seeds = (usesAuxiliary(model.method) ? (["first"] as const) : (["first", "second"] as const)).map(
    (field) =>
      new StartHandle(plot, {
        symbol: bracketed ? (field === "first" ? "a" : "b") : field === "first" ? "x₀" : "x₁",
        accessibleName: field === "first" ? firstName : secondName,
        format: formatNumber,
        hold: (held) => viewport.hold(held),
        frame: (framed) => viewport.frameStarts(framed),
        move: (x) => model.moveStart(field, x),
        limits: () => {
          const { first, second } = model.runProperty.value.problem;
          if (!bracketed) {
            return [-1e6, 1e6];
          }
          return field === "first" ? [-1e6, second - gap()] : [first + gap(), 1e6];
        },
      }),
  );
  graph.addChild(new Node({ children: seeds, excludeInvisibleChildrenFromBounds: true }));

  let sampledProblem: Problem | null = null;
  let sampledBounds: GraphBounds | null = null;

  function drawFunction(problem: Problem, bounds: GraphBounds): void {
    const { minX, maxX, minY, maxY } = bounds;
    const xSpan = maxX - minX;
    const ySpan = maxY - minY;
    const xView = (x: number) => plot.left + ((x - minX) / xSpan) * plot.width;
    const yView = (y: number) => plot.bottom - ((y - minY) / ySpan) * plot.height;
    const fractions = Array.from({ length: TICKS }, (_, i) => i / (TICKS - 1));
    const xLabels = axisLabels(fractions.map((fraction) => minX + fraction * xSpan));
    const yLabels = axisLabels(fractions.map((fraction) => maxY - fraction * ySpan));
    xNote.string = xLabels.note;
    xNote.right = xName.left - 10;
    xNote.bottom = xName.bottom;
    yNote.string = yLabels.note;
    yNote.left = yName.right + 14;
    yNote.bottom = yName.bottom;
    const gridShape = new Shape();
    for (const [i, fraction] of fractions.entries()) {
      const x = minX + fraction * xSpan;
      const y = maxY - fraction * ySpan;
      const xPixel = xView(x);
      const yPixel = yView(y);
      gridShape.moveTo(xPixel, plot.top).lineTo(xPixel, plot.bottom);
      gridShape.moveTo(plot.left, yPixel).lineTo(plot.right, yPixel);
      const xTick = ticks[i];
      const yTick = ticks[i + TICKS];
      if (xTick && yTick) {
        xTick.string = xLabels.labels[i] ?? "";
        xTick.centerX = Math.min(GRAPH_WIDTH - xTick.width / 2 - 4, xPixel);
        xTick.top = plot.bottom + 6;
        yTick.string = yLabels.labels[i] ?? "";
        yTick.right = plot.left - 6;
        yTick.centerY = yPixel;
      }
    }
    grid.shape = gridShape;
    const axesShape = new Shape();
    if (minY <= 0 && maxY >= 0) {
      axesShape.moveTo(plot.left, yView(0)).lineTo(plot.right, yView(0));
    }
    if (minX <= 0 && maxX >= 0) {
      axesShape.moveTo(xView(0), plot.top).lineTo(xView(0), plot.bottom);
    }
    axes.shape = axesShape;
    const diagonalLow = Math.max(minX, minY);
    const diagonalHigh = Math.min(maxX, maxY);
    reference.shape =
      fixed && diagonalLow < diagonalHigh
        ? new Shape().moveTo(xView(diagonalLow), yView(diagonalLow)).lineTo(xView(diagonalHigh), yView(diagonalHigh))
        : null;
    curve.shape = sampleCurve(fixed ? problem.auxiliary : problem.f, bounds, xView, yView);
  }

  const strings = StringManager.getInstance().getSolverStrings();
  Multilink.multilink(
    [
      model.runProperty,
      viewport.boundsProperty,
      model.showTrailProperty,
      strings.keptRegionStringProperty,
      strings.discardedRegionStringProperty,
      strings.rejectedPointStringProperty,
    ],
    (run, bounds) => {
      if (run.problem !== sampledProblem || bounds !== sampledBounds) {
        drawFunction(run.problem, bounds);
        sampledProblem = run.problem;
        sampledBounds = bounds;
      }
      const { minX, maxX, minY, maxY } = bounds;
      const xView = (x: number) => plot.left + limitProjected((x - minX) / (maxX - minX)) * plot.width;
      const yView = (y: number) => plot.bottom - limitProjected((y - minY) / (maxY - minY)) * plot.height;
      overlay.draw(model, run, xView, yView);
      for (const [index, seed] of seeds.entries()) {
        seed.place(index === 0 ? run.problem.first : run.problem.second, bounds);
      }
    },
  );
  return graph;
}
