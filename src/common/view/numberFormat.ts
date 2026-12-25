import { roundSymmetric, toFixed } from "scenerystack/dot";
import type { Iteration } from "../model/solver.js";

const DEFAULT_DECIMALS = 7;
const MAX_SIGNIFICANT_DIGITS = 17;
/** Longest tick label, in characters, that fits beside the graph at full size. */
const MAX_TICK_LENGTH = 7;

const SUPERSCRIPTS: Record<string, string> = {
  "-": "⁻",
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

function tenToThe(exponent: number): string {
  return `10${[...String(exponent)].map((character) => SUPERSCRIPTS[character] ?? character).join("")}`;
}

/** 1e-6 as "10⁻⁶". */
export function powerOfTen(value: number): string {
  return tenToThe(roundSymmetric(Math.log10(value)));
}

// Display both small residuals and large divergent estimates without rounding them to zero.
export function formatNumber(value: number, decimals = DEFAULT_DECIMALS): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 1e5 || (magnitude > 0 && magnitude < 1e-4)) {
    return value.toExponential(3);
  }
  const wholeDigits = magnitude >= 1 ? Math.floor(Math.log10(magnitude)) + 1 : 1;
  return String(Number(toFixed(value, Math.min(decimals, MAX_SIGNIFICANT_DIGITS - wholeDigits))));
}

/** Decimals that keep an estimate apart from the previous one and the ends of its bracket apart. */
export function estimateDecimals({ size, movement }: Pick<Iteration, "size" | "movement">): number {
  const changes = [size, movement].filter((change) => change !== null && change > 0) as number[];
  const smallest = Math.min(1, ...changes);
  return Math.max(DEFAULT_DECIMALS, Math.ceil(-Math.log10(smallest)));
}

/**
 * Short labels for evenly spaced axis ticks. When the ticks are tiny, huge or nearly equal, they
 * share a power of ten and an offset, given in `note`: value = label × 10ⁿ + offset.
 */
export function axisLabels(ticks: readonly number[]): { labels: string[]; note: string } {
  const low = Math.min(...ticks);
  const span = Math.max(...ticks) - low;
  const magnitude = Math.max(...ticks.map(Math.abs));
  const unit = 10 ** Math.floor(Math.log10(span));
  const offset = magnitude > 10 * span ? Number((Math.floor(low / unit) * unit).toPrecision(15)) : 0;
  const shifted = ticks.map((tick) => tick - offset);
  const write = (power: number) => {
    const spacing = span / (ticks.length - 1) / 10 ** power;
    const decimals = Math.max(0, 1 - Math.floor(Math.log10(spacing)));
    return shifted.map((tick) => String(Number(toFixed(tick / 10 ** power, decimals))));
  };
  const exponent = Math.floor(Math.log10(Math.max(...shifted.map(Math.abs))));
  const plain = exponent >= -1 && exponent <= 4 ? write(0) : [];
  const fits = plain.length > 0 && plain.every((text) => text.length <= MAX_TICK_LENGTH);
  const factor = fits ? "" : `×${tenToThe(exponent)}`;
  const shift = offset === 0 ? "" : `${offset < 0 ? "−" : "+"} ${Math.abs(offset)}`;
  return { labels: fits ? plain : write(exponent), note: [factor, shift].filter(Boolean).join(" ") };
}
