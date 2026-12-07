import assert from "node:assert/strict";
import { test } from "node:test";
import { getDonutBackground } from "../components/shared/charts/DonutChart/donutChartGeometry";

const slices = (...values: number[]) => values.map((value, index) => ({ value, color: ["a", "b", "c"][index] }));

test("donut: arcs are proportional and close the circle", () => {
  assert.equal(
    getDonutBackground(slices(2, 1, 1), "empty"),
    "conic-gradient(a 0deg 180deg, b 180deg 270deg, c 270deg 360deg)",
  );
});

test("donut: no registrations gives a plain ring", () => {
  assert.equal(getDonutBackground(slices(0, 0, 0), "empty"), "empty");
  assert.equal(getDonutBackground([], "empty"), "empty");
});

test("donut: negative and invalid values take no arc", () => {
  assert.equal(
    getDonutBackground(slices(-1, Number.NaN, 3), "empty"),
    "conic-gradient(a 0deg 0deg, b 0deg 0deg, c 0deg 360deg)",
  );
});
