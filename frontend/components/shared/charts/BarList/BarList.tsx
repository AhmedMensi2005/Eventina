import { getBars, type BarListItem } from "./barListGeometry";
import styles from "./BarList.module.css";

type Props = {
  items: BarListItem[];
  ariaLabel: string;
  emptyMessage: string;
  max?: number;
  formatValue?: (value: number) => string;
};

export default function BarList({ items, ariaLabel, emptyMessage, max, formatValue = String }: Props) {
  if (items.length === 0) return <p className={styles.empty}>{emptyMessage}</p>;

  return (
    <ul className={styles.list} aria-label={ariaLabel}>
      {getBars(items, max).map((bar) => (
        <li key={bar.id} className={styles.item}>
          <span className={styles.row}>
            <span>{bar.label}</span>
            <strong>{formatValue(bar.value)}</strong>
          </span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.bar} style={{ width: `${bar.width}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
