import { BooleanProperty, DerivedProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import type { TModel } from "scenerystack/joist";
import { TimeSpeed } from "scenerystack/scenery-phet";
import { SECONDS_PER_STEP, TOLERANCE, TOLERANCES } from "../../RootFindingConstants.js";
import { TimeModel } from "../TimeModel.js";
import { Prediction } from "./Prediction.js";
import {
  type Field,
  type Inputs,
  type Method,
  type Preset,
  type Problem,
  presetInputs,
  validateInputs,
} from "./problems.js";
import { foundRoot, type Iteration, RootSolver, type Status } from "./solver.js";

/** Whether a run from the current start ends on a root; the student predicts one before stepping. */
export const outcomes = ["finds", "fails"] as const;
export type Outcome = (typeof outcomes)[number];

type Run = { problem: Problem; history: readonly Iteration[]; status: Status; bracket: RootSolver["bracket"] };

function sameInputs(a: Inputs, b: Inputs): boolean {
  return a.function === b.function && a.auxiliary === b.auxiliary && a.first === b.first && a.second === b.second;
}

export class RootFindingModel implements TModel {
  public readonly timer = new TimeModel({
    timeSpeedMultipliers: new Map([
      [TimeSpeed.FAST, 3],
      [TimeSpeed.NORMAL, 1],
      [TimeSpeed.SLOW, 1 / 3],
    ]),
  });
  /** Convergence tolerance; changing it replays the run to the same step. */
  public readonly toleranceProperty: Property<number>;
  /** Whether earlier estimates stay marked on the x-axis. */
  public readonly showTrailProperty = new BooleanProperty(true);
  public readonly inputsProperty: Property<Inputs>;
  public readonly appliedInputsProperty: Property<Inputs>;
  public readonly runProperty: Property<Run>;
  public readonly presetProperty = new Property<Preset | "custom">("cubic");
  public readonly invalidFieldProperty = new Property<Field | null>(null);
  /**
   * Before the first step: will this method find the root from here? Step and Run open once the
   * student commits. Applying a different problem asks again. So does a new outcome (after a handle
   * move or a tolerance change), but only at the start of a run, before any step shows the answer.
   */
  public readonly prediction: Prediction<Outcome>;
  /** True while the fields hold edits that Apply has not taken up; a prediction waits for it. */
  public readonly editsPendingProperty: TReadOnlyProperty<boolean>;
  private solver: RootSolver;
  private nextStepTime = SECONDS_PER_STEP;

  public readonly method: Method;

  /**
   * @param method - the root-finding method this screen runs
   * @param initialTolerance - the tolerance the screen starts with and Reset All restores; one of TOLERANCES
   */
  public constructor(method: Method, initialTolerance = TOLERANCE) {
    this.method = method;
    this.toleranceProperty = new Property<number>(initialTolerance, { validValues: TOLERANCES });
    const inputs = presetInputs(method, "cubic");
    const result = validateInputs(method, inputs);
    if (!("problem" in result)) {
      throw new Error("Invalid default preset");
    }
    this.inputsProperty = new Property(inputs);
    this.appliedInputsProperty = new Property(inputs);
    this.solver = new RootSolver(method, result.problem, this.toleranceProperty.value);
    this.runProperty = new Property(this.snapshot(result.problem));
    this.presetProperty.lazyLink((preset) => {
      if (preset !== "custom") {
        this.loadPreset(preset);
      }
    });
    this.toleranceProperty.lazyLink(() => {
      this.replay(this.runProperty.value.problem, this.stepsTaken());
    });
    this.prediction = new Prediction(() => this.outcome);
    this.editsPendingProperty = new DerivedProperty(
      [this.inputsProperty, this.appliedInputsProperty],
      (draft, applied) => !sameInputs(draft, applied),
    );
  }

  /** Runs a fresh solver on the current problem to its end: does it converge on a root? */
  public get outcome(): Outcome {
    const solver = new RootSolver(this.method, this.runProperty.value.problem, this.toleranceProperty.value);
    while (solver.advance()) {
      // Each step changes the solver's status; ITERATION_LIMIT bounds the loop.
    }
    return foundRoot(solver.status) ? "finds" : "fails";
  }

  /** Commits the student's prediction, unless unapplied edits leave the problem in question unclear. */
  public predict(outcome: Outcome): void {
    if (!this.editsPendingProperty.value) {
      this.prediction.commit(outcome);
    }
  }

  /** At the start of a run, asks again if the verdict no longer describes the run. */
  private rearmIfStale(): void {
    const { answeredAs } = this.prediction;
    if (answeredAs !== null && this.stepsTaken() === 0 && answeredAs !== this.outcome) {
      this.prediction.reset();
    }
  }

  private snapshot(
    problem: Problem,
    history: readonly Iteration[] = this.solver.initial ? [this.solver.initial] : [],
  ): Run {
    return { problem, history, status: this.solver.status, bracket: this.solver.bracket };
  }

  private loadPreset(preset: Preset): void {
    this.prediction.reset();
    this.inputsProperty.value = presetInputs(this.method, preset);
    this.apply();
  }

  public edit(field: Field, value: string): void {
    this.presetProperty.value = "custom";
    this.inputsProperty.value = { ...this.inputsProperty.value, [field]: value };
    if (this.invalidFieldProperty.value === field) {
      this.invalidFieldProperty.value = null;
    }
  }

  public apply(): boolean {
    const inputs = this.inputsProperty.value;
    const result = validateInputs(this.method, inputs);
    if ("field" in result) {
      this.invalidFieldProperty.value = result.field;
      return false;
    }
    this.invalidFieldProperty.value = null;
    if (!sameInputs(inputs, this.appliedInputsProperty.value)) {
      this.prediction.reset();
    }
    this.appliedInputsProperty.value = inputs;
    this.start(result.problem);
    return true;
  }

  private start(problem: Problem): void {
    this.stopClock();
    this.solver = new RootSolver(this.method, problem, this.toleranceProperty.value);
    this.runProperty.value = this.snapshot(problem);
    this.rearmIfStale();
  }

  /**
   * Move one starting value of the applied setup, as a drag on the graph does,
   * and replay the run to the same step so the student sees how the iterations
   * respond. Unapplied edits to the other fields are left pending.
   */
  public moveStart(field: "first" | "second", value: number): void {
    const text = String(value);
    const applied = { ...this.appliedInputsProperty.value, [field]: text };
    const result = validateInputs(this.method, applied);
    if (!("problem" in result)) {
      return;
    }
    const steps = this.stepsTaken();
    this.presetProperty.value = "custom";
    this.inputsProperty.value = { ...this.inputsProperty.value, [field]: text };
    this.appliedInputsProperty.value = applied;
    if (this.invalidFieldProperty.value === field) {
      this.invalidFieldProperty.value = null;
    }
    this.replay(result.problem, steps);
  }

  private stepsTaken(): number {
    return this.runProperty.value.history.filter((row) => row.kind !== "initial").length;
  }

  /** Starts the problem over and advances it up to `steps` times (fewer if it stops). */
  private replay(problem: Problem, steps: number): void {
    this.stopClock();
    this.solver = new RootSolver(this.method, problem, this.toleranceProperty.value);
    const history = this.solver.initial ? [this.solver.initial] : [];
    for (let i = 0; i < steps; i++) {
      const iteration = this.solver.advance();
      if (!iteration) {
        break;
      }
      history.push(iteration);
    }
    this.runProperty.value = this.snapshot(problem, history);
    this.rearmIfStale();
  }

  /** Pauses and rewinds the clock but keeps the chosen speed. */
  private stopClock(): void {
    this.timer.isPlayingProperty.value = false;
    this.timer.timeProperty.reset();
    this.nextStepTime = SECONDS_PER_STEP;
  }

  public restart(): void {
    this.start(this.runProperty.value.problem);
  }

  public stepOnce(): void {
    const { problem, history, status } = this.runProperty.value;
    if (status !== "ready" && status !== "working") {
      return;
    }
    const iteration = this.solver.advance();
    this.runProperty.value = this.snapshot(problem, iteration ? [...history, iteration] : history);
    if (this.solver.status !== "working") {
      this.pause();
    }
  }

  public step(dt: number): void {
    this.timer.step(dt);
    if (this.timer.isPlayingProperty.value && this.timer.timeProperty.value >= this.nextStepTime) {
      this.nextStepTime = this.timer.timeProperty.value + SECONDS_PER_STEP;
      this.stepOnce();
    }
  }

  public pause(): void {
    this.timer.isPlayingProperty.value = false;
  }

  public reset(): void {
    this.prediction.reset();
    this.timer.reset();
    this.showTrailProperty.reset();
    // Back to the initial tolerance before the preset reloads, so the run is replayed only once.
    this.toleranceProperty.reset();
    if (this.presetProperty.value === "cubic") {
      this.loadPreset("cubic");
    } else {
      this.presetProperty.value = "cubic";
    }
  }

  public dispose(): void {
    this.prediction.dispose();
    this.editsPendingProperty.dispose();
    this.showTrailProperty.dispose();
    this.toleranceProperty.dispose();
    this.invalidFieldProperty.dispose();
    this.presetProperty.dispose();
    this.runProperty.dispose();
    this.appliedInputsProperty.dispose();
    this.inputsProperty.dispose();
    this.timer.dispose();
  }
}
