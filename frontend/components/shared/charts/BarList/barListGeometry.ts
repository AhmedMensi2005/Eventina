export type BarListItem = { id: string; label: string; value: number };

// Returns each bar with its value and its width as a percentage of "max".
export function getBars(items: BarListItem[], max?: number) {
  // Negative and invalid numbers are drawn as zero.
  const values = items.map((item) => (Number.isFinite(item.value) && item.value > 0 ? item.value : 0));
  const largest = values.reduce((highest, value) => Math.max(highest, value), 0);
  const scale = max !== undefined && Number.isFinite(max) && max > 0 ? max : largest;

  return items.map((item, index) => ({
    id: item.id,
    label: item.label,
    value: values[index],
    width: scale > 0 ? Math.min((values[index] / scale) * 100, 100) : 0,
  }));
}

// Empty rows needed to keep the list at least "minRows" high.
export function getPlaceholderCount(itemCount: number, minRows: number) {
  return Math.max(minRows - itemCount, 0);
}
