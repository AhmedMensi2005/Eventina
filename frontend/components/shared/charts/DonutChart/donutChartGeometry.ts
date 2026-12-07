export type DonutSlice = { value: number; color: string };

// The ring is a CSS conic gradient: one arc per slice, in the order given.
export function getDonutBackground(slices: DonutSlice[], emptyColor: string) {
  // Negative and invalid numbers are drawn as zero.
  const values = slices.map((slice) => (Number.isFinite(slice.value) && slice.value > 0 ? slice.value : 0));
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return emptyColor;

  let before = 0;
  const arcs = slices.map((slice, index) => {
    const start = (before / total) * 360;
    before += values[index];
    return `${slice.color} ${start}deg ${(before / total) * 360}deg`;
  });

  return `conic-gradient(${arcs.join(", ")})`;
}
