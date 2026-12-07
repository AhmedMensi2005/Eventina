import { getBars, getPlaceholderCount, type BarListItem } from "./barListGeometry";
import styles from "./BarList.module.css";

type Props = {
  items: BarListItem[];
  ariaLabel: string;
  emptyMessage: string;
  max?: number;
  minRows?: number;
  formatValue?: (value: number) => string;
  color?: string;
  compact?: boolean;
};

export default function BarList({ items, ariaLabel, emptyMessage, max, minRows = 0, formatValue = String, color, compact = false }: Props) {
  const placeholders = getPlaceholderCount(items.length, minRows);

  return (
    <div className={styles.wrapper} data-compact={compact || undefined}>
      {(items.length > 0 || placeholders > 0) && (
        <ul className={styles.list} aria-label={ariaLabel}>
          {getBars(items, max).map((bar) => (
            <li key={bar.id} className={styles.row}>
              <span className={styles.label}>{bar.label}</span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.bar} style={{ width: `${bar.width}%`, background: color }} />
              </span>
              <strong className={styles.value}>{formatValue(bar.value)}</strong>
            </li>
          ))}
          {Array.from({ length: placeholders }, (_, index) => (
            <li key={`placeholder-${index}`} className={styles.row} aria-hidden="true">
              <span className={`${styles.label} ${styles.placeholder}`}>—</span>
              <span className={styles.track} />
              <span className={styles.value} />
            </li>
          ))}
        </ul>
      )}
      {items.length === 0 && emptyMessage && <p className={styles.empty}>{emptyMessage}</p>}
    </div>
  );
}
