import assert from "node:assert/strict";
import { test } from "node:test";
import { getBars } from "../components/shared/charts/BarList/barListGeometry";
import { getLineChartGeometry } from "../components/shared/charts/LineChart/lineChartGeometry";

const coordinates = (values: number[]) =>
  getLineChartGeometry(values.map((value, index) => ({ label: `L${index}`, value })))
    .points.map(({ x, y }) => [x, y]);

test("line chart: empty data has no points", () => {
  assert.deepEqual(getLineChartGeometry([]), { points: [], max: 0 });
});

test("line chart: points spread over the width, largest value at the top", () => {
  assert.deepEqual(coordinates([0, 5, 10]), [[0, 100], [50, 50], [100, 0]]);
});

test("line chart: a single point is centred, a single zero stays on the baseline", () => {
  assert.deepEqual(coordinates([7]), [[50, 50]]);
  assert.deepEqual(coordinates([0]), [[50, 100]]);
});

test("line chart: all zeros give a flat baseline", () => {
  assert.deepEqual(coordinates([0, 0]), [[0, 100], [100, 100]]);
});

test("line chart: negative and invalid values are drawn as zero", () => {
  const { points, max } = getLineChartGeometry(
    [-3, Number.NaN, Number.POSITIVE_INFINITY, 4].map((value) => ({ label: "x", value })),
  );
  assert.deepEqual(points.map((point) => point.value), [0, 0, 0, 4]);
  assert.equal(max, 4);
});

const items = (values: number[]) => values.map((value, index) => ({ id: String(index), label: "x", value }));
const widths = (values: number[], max?: number) => getBars(items(values), max).map((bar) => bar.width);

test("bar list: widths relative to the largest value or to max", () => {
  assert.deepEqual(widths([5, 10]), [50, 100]);
  assert.deepEqual(widths([5, 10], 20), [25, 50]);
  assert.deepEqual(widths([30], 20), [100]);
});

test("bar list: empty, all zero and invalid values never divide by zero", () => {
  assert.deepEqual(widths([]), []);
  assert.deepEqual(widths([0, 0]), [0, 0]);
  assert.deepEqual(widths([0, 0], 0), [0, 0]);
  assert.deepEqual(widths([-1, Number.NaN, 2]), [0, 0, 100]);
});
