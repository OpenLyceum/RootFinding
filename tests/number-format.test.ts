import { describe, expect, it } from "vitest";
import { axisLabels, estimateDecimals, formatNumber, powerOfTen } from "../src/common/view/numberFormat.js";

const ticks = (min: number, max: number) => [0, 1, 2, 3, 4].map((i) => min + ((max - min) * i) / 4);

describe("estimate digits", () => {
  it("shows enough decimals to tell late estimates apart", () => {
    expect(formatNumber(1.5213797068)).toBe("1.5213797");
    const decimals = estimateDecimals({ size: 0.4, movement: 1e-10 });
    expect(formatNumber(1.5213797068, decimals)).not.toBe(formatNumber(1.5213797069, decimals));
    expect(estimateDecimals({ size: 0.5, movement: null })).toBe(7);
    expect(estimateDecimals({ size: 0, movement: null })).toBe(7);
    expect(formatNumber(1.5, 15)).toBe("1.5");
    expect(powerOfTen(1e-10)).toBe("10⁻¹⁰");
  });
});

describe("axis labels", () => {
  it("leaves ordinary ranges alone", () => {
    expect(axisLabels(ticks(-1, 3))).toEqual({ labels: ["-1", "0", "1", "2", "3"], note: "" });
  });

  it("moves a shared power of ten into the note", () => {
    expect(axisLabels(ticks(-0.00004, 0.00004))).toEqual({ labels: ["-4", "-2", "0", "2", "4"], note: "×10⁻⁵" });
  });

  it("moves a shared offset into the note", () => {
    const { labels, note } = axisLabels(ticks(1.5213774, 1.5213814));
    expect(labels).toEqual(["0.4", "1.4", "2.4", "3.4", "4.4"]);
    expect(note).toBe("×10⁻⁶ + 1.521377");
  });

  it("keeps every label short and distinct at any zoom", () => {
    for (const center of [0, 1.5213797, -1.5213797, 2300, -8e5]) {
      for (let exponent = -9; exponent <= 9; exponent++) {
        for (const width of [1.03, 2.5, 7.77]) {
          const span = width * 10 ** exponent;
          const { labels } = axisLabels(ticks(center - span / 3, center + span));
          expect(new Set(labels).size).toBe(5);
          expect(Math.max(...labels.map((text) => text.length))).toBeLessThanOrEqual(7);
        }
      }
    }
  });
});
