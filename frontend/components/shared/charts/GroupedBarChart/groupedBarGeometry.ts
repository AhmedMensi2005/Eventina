export type GroupedBarGroup = { id: string; label: string; caption: string; values: [number, number] };

// Heights are percentages of the largest value of the whole chart.
export function getGroupedBars(groups: GroupedBarGroup[]) {
  const clean = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
  const max = groups.reduce((highest, group) => Math.max(highest, ...group.values.map(clean)), 0);

  return groups.map((group) => ({
    ...group,
    heights: group.values.map((value) => (max > 0 ? (clean(value) / max) * 100 : 0)),
  }));
}
