import { Multilink } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, Rectangle, RichText, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";
import Colors from "../../RootFindingColors.js";
import { SETUP_WIDTH } from "../../RootFindingConstants.js";
import { isBracketed, type Method } from "../model/problems.js";
import type { RootFindingModel } from "../model/RootFindingModel.js";
import { foundRoot, type Iteration } from "../model/solver.js";
import { estimateDecimals, formatNumber } from "./numberFormat.js";

type Strings = ReturnType<StringManager["getSolverStrings"]>;
type Run = RootFindingModel["runProperty"]["value"];
type Explanation = readonly [string, string, string];
const TAG_WIDTH = 76;
const ROW_HEIGHT = 39;
const GAP = 8;

/** Placeholders that hold positions on the x-axis; the others hold values and slopes of f. */
const POSITIONS = new Set(["x", "a", "b", "low", "high", "from", "second", "third", "candidate"]);

function translate(property: { value: string }, values: Record<string, number>, row?: Iteration): string {
  const decimals = row && estimateDecimals(row);
  return StringUtils.fillIn(
    property.value,
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        Number.isFinite(value) ? formatNumber(value, POSITIONS.has(key) ? decimals : undefined) : "—",
      ]),
    ),
  );
}

function startingValues(s: Strings, method: Method, run: Run): string {
  const { first, second, f } = run.problem;
  if (isBracketed(method)) {
    return translate(s.bracketSourceStringProperty, { a: first, b: second, fa: f(first), fb: f(second) });
  }
  return method === "secant"
    ? translate(s.initialPairStringProperty, { from: first, second })
    : translate(s.initialSingleStringProperty, { from: first });
}

function stepSource(s: Strings, row: Iteration): string {
  const { previousBracket, from, second, slope, third } = row;
  if (previousBracket) {
    const [a, b] = previousBracket;
    const endpoints = translate(s.bracketSourceStringProperty, { a: a.x, b: b.x, fa: a.y, fb: b.y }, row);
    return third
      ? `${endpoints} ${translate(s.brentThirdStringProperty, { third: third.x, ty: third.y }, row)}`
      : endpoints;
  }
  if (row.kind === "cobweb" && from) {
    return translate(s.cobwebSourceStringProperty, { from: from.x }, row);
  }
  if (from && slope !== null) {
    return translate(s.tangentSourceStringProperty, { from: from.x, fy: from.y, slope }, row);
  }
  return from && second
    ? translate(s.secantSourceStringProperty, { from: from.x, fy: from.y, second: second.x, sy: second.y }, row)
    : "";
}

const fallbackKeys = {
  outside: "brentOutsideStringProperty",
  progress: "brentProgressStringProperty",
  tolerance: "brentToleranceStringProperty",
  nonfinite: "brentNonfiniteStringProperty",
} as const;

function stepConstruction(s: Strings, row: Iteration): string {
  const {
    estimate: { x },
    from,
    slope,
    previousBracket,
    fallback,
  } = row;
  switch (row.kind) {
    case "midpoint": {
      if (!previousBracket) {
        return "";
      }
      const midpoint = translate(
        s.midpointBuildStringProperty,
        {
          a: previousBracket[0].x,
          b: previousBracket[1].x,
          x,
        },
        row,
      );
      return fallback
        ? `${translate(s[fallbackKeys[fallback.reason]], { candidate: fallback.candidate }, row)} ${midpoint}`
        : midpoint;
    }
    case "tangent":
      return from && slope !== null
        ? translate(s.tangentBuildStringProperty, { from: from.x, fy: from.y, slope, x }, row)
        : "";
    case "chord":
      return translate(s.chordBuildStringProperty, { x }, row);
    case "secant":
      return translate(s.secantBuildStringProperty, { x }, row);
    case "inverseQuadratic":
      return translate(s.inverseBuildStringProperty, { x }, row);
    case "cobweb":
      return translate(s.cobwebBuildStringProperty, { x }, row);
    case "initial":
      return "";
  }
}

/** What the latest step means: the next guess while the run goes on, or how the run ended. */
function decide(
  s: Strings,
  method: Method,
  { status }: Run,
  row: Iteration,
  values: { x: number; residual: number; count: number },
): string {
  if (status === "exact") {
    return translate(
      method === "fixedPoint" ? s.fixedExactDecisionStringProperty : s.exactDecisionStringProperty,
      values,
      row,
    );
  }
  if (foundRoot(status)) {
    return translate(
      status === "precision" ? s.precisionDecisionStringProperty : s.convergedDecisionStringProperty,
      values,
      row,
    );
  }
  if (status === "cycle") {
    return translate(s.cycleDecisionStringProperty, values, row);
  }
  if (status === "limit") {
    return translate(s.limitDecisionStringProperty, values, row);
  }
  if (status !== "ready" && status !== "working") {
    return translate(s.failedDecisionStringProperty, values, row);
  }
  return row.bracket
    ? translate(
        s.keptDecisionStringProperty,
        { x: values.x, fx: row.estimate.y, low: row.bracket[0].x, high: row.bracket[1].x },
        row,
      )
    : translate(s.openDecisionStringProperty, values, row);
}

function explain(s: Strings, method: Method, run: Run): Explanation {
  const row = run.history.at(-1);
  const methodDescription = s[`${method}DescriptionStringProperty`].value;
  if (!row) {
    return [
      startingValues(s, method, run),
      methodDescription,
      run.status === "ready" ? s.readyDecisionStringProperty.value : s[`${run.status}StringProperty`].value,
    ];
  }
  const { x, y } = row.estimate;
  const values = { x, residual: Math.abs(y), count: run.history.length };
  const decision = decide(s, method, run, row, values);
  return [
    row.kind === "initial" ? startingValues(s, method, run) : stepSource(s, row),
    row.kind === "initial" ? methodDescription : stepConstruction(s, row),
    decision,
  ];
}

export function createStepExplanation(model: RootFindingModel): Node {
  const s = StringManager.getInstance().getSolverStrings();
  const tags = [s.stepSourcesStringProperty, s.stepConstructionStringProperty, s.stepDecisionStringProperty];
  const colors = [Colors.accentColorProperty, Colors.constructionColorProperty, Colors.functionCurveColorProperty];
  const rows = tags.map((tag, index) => {
    const text = new RichText("", {
      lineWrap: SETUP_WIDTH - TAG_WIDTH - GAP - 11,
      font: new PhetFont(13),
      fill: Colors.textColorProperty,
      maxHeight: ROW_HEIGHT,
      accessibleParagraph: null,
    });
    const tint = colors[index] ?? Colors.textColorProperty;
    const heading = new Text(tag, {
      font: new PhetFont({ size: 13, weight: "bold" }),
      fill: tint,
      maxWidth: TAG_WIDTH - 10,
    });
    const row = new HBox({
      align: "top",
      spacing: GAP,
      children: [
        new Rectangle(0, 0, 3, ROW_HEIGHT - 7, { fill: tint, cornerRadius: 2 }),
        new Node({ children: [new Rectangle(0, 0, TAG_WIDTH - 10, ROW_HEIGHT), heading] }),
        text,
      ],
    });
    return { row, text };
  });
  const screenReader = new Node({ tagName: "p" });
  const panel = new VBox({
    align: "left",
    spacing: 2,
    children: [...rows.map(({ row }) => row), screenReader],
    pdomOrder: [screenReader],
  });
  Multilink.multilinkAny([model.runProperty, ...Object.values(s)], () => {
    const content = explain(s, model.method, model.runProperty.value);
    rows.forEach(({ text }, index) => {
      text.string = content[index] ?? "";
    });
    screenReader.innerContent = tags.map((tag, i) => `${tag.value}. ${content[i]}`).join(" ");
  });
  return panel;
}
