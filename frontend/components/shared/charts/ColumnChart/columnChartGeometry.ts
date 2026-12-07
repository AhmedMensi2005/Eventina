export type ColumnItem = { id: string; label: string; value: number };

// Each column with its height in percent. The first largest value is highlighted.
export function getColumns(items: ColumnItem[]) {
  const values = items.map((item) => (Number.isFinite(item.value) && item.value > 0 ? item.value : 0));
  const max = values.reduce((highest, value) => Math.max(highest, value), 0);
  const best = max > 0 ? values.indexOf(max) : -1;

  return items.map((item, index) => ({
    ...item,
    value: values[index],
    height: max > 0 ? (values[index] / max) * 100 : 0,
    highlighted: index === best,
    empty: max === 0,
  }));
}
