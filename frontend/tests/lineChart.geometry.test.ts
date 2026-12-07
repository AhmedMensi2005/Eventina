import assert from "node:assert/strict";
import { test } from "node:test";
import { getBars, getPlaceholderCount } from "../components/shared/charts/BarList/barListGeometry";
import { getLineChartGeometry, getTickIndexes } from "../components/shared/charts/LineChart/lineChartGeometry";

const geometry = (values: number[]) =>
  getLineChartGeometry(values.map((value, index) => ({ label: `L${index}`, value })));
const coordinates = (values: number[]) => geometry(values).points.map(({ x, y }) => [x, y]);

test("line chart: empty data still has a y axis", () => {
  assert.deepEqual(getLineChartGeometry([]), {
    points: [],
    max: 4,
    yTicks: [4, 3, 2, 1, 0],
    xTicks: [],
    empty: true,
  });
});

test("line chart: all zeros keep the x axis but draw no line", () => {
  const { empty, xTicks } = geometry([0, 0, 0]);
  assert.equal(empty, true);
  assert.deepEqual(xTicks, [0, 1, 2]);
});

test("line chart: points spread over the width, top of the axis is a multiple of 4", () => {
  assert.deepEqual(coordinates([0, 4, 8]), [[0, 100], [50, 50], [100, 0]]);
  assert.equal(geometry([9]).max, 12);
  assert.deepEqual(geometry([9]).yTicks, [12, 9, 6, 3, 0]);
  assert.equal(geometry([1]).empty, false);
});

test("line chart: a single point is centred horizontally", () => {
  assert.deepEqual(coordinates([2]), [[50, 50]]);
});

test("line chart: at most 7 x labels, always including the first and last", () => {
  assert.deepEqual(getTickIndexes(7), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(getTickIndexes(24), [0, 4, 8, 12, 15, 19, 23]);
  assert.deepEqual(getTickIndexes(30), [0, 5, 10, 15, 19, 24, 29]);
});

test("line chart: negative and invalid values are drawn as zero", () => {
  const { points, max } = geometry([-3, Number.NaN, Number.POSITIVE_INFINITY, 4]);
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

test("bar list: pads up to the minimum number of rows", () => {
  assert.equal(getPlaceholderCount(0, 5), 5);
  assert.equal(getPlaceholderCount(3, 5), 2);
  assert.equal(getPlaceholderCount(8, 5), 0);
  assert.equal(getPlaceholderCount(0, 0), 0);
});
