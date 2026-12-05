export type LineChartPoint = { label: string; value: number };

export type PlottedPoint = LineChartPoint & { x: number; y: number };

// Negative and invalid numbers are drawn as zero.
export function toChartValue(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

// x and y are percentages of the plot area; y = 0 is the top.
export function getLineChartGeometry(data: LineChartPoint[]) {
  const values = data.map((point) => toChartValue(point.value));
  const max = values.reduce((highest, value) => Math.max(highest, value), 0);

  const points: PlottedPoint[] = data.map((point, index) => {
    const value = values[index];
    const single = data.length === 1;
    return {
      label: point.label,
      value,
      x: single ? 50 : (index / (data.length - 1)) * 100,
      // All zeros stay on the baseline; a lone non-zero point is centred.
      y: max === 0 ? 100 : single ? 50 : 100 - (value / max) * 100,
    };
  });

  return { points, max };
}
