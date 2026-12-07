export type LineChartPoint = { label: string; value: number };

export type PlottedPoint = LineChartPoint & { x: number; y: number };

const Y_STEPS = 4;
const MAX_X_TICKS = 7;

// Negative and invalid numbers are drawn as zero.
export function toChartValue(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

// Positions of the points whose label is written under the x axis.
export function getTickIndexes(count: number, maxTicks = MAX_X_TICKS) {
  if (count <= maxTicks) return Array.from({ length: count }, (_, index) => index);
  return Array.from({ length: maxTicks }, (_, tick) => Math.round((tick * (count - 1)) / (maxTicks - 1)));
}

// x and y are percentages of the plot area; y = 0 is the top.
export function getLineChartGeometry(data: LineChartPoint[]) {
  const values = data.map((point) => toChartValue(point.value));
  const largest = values.reduce((highest, value) => Math.max(highest, value), 0);
  // The top of the y axis is a multiple of 4, so every grid line has a whole number.
  const max = Math.max(Math.ceil(largest / Y_STEPS), 1) * Y_STEPS;

  const points: PlottedPoint[] = data.map((point, index) => ({
    label: point.label,
    value: values[index],
    x: data.length === 1 ? 50 : (index / (data.length - 1)) * 100,
    y: 100 - (values[index] / max) * 100,
  }));

  return {
    points,
    max,
    // From the top grid line down to zero.
    yTicks: Array.from({ length: Y_STEPS + 1 }, (_, step) => max - (step * max) / Y_STEPS),
    xTicks: getTickIndexes(data.length),
    // Without any value above zero only the axes are drawn.
    empty: largest === 0,
  };
}
