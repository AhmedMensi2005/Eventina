import { getColumns, type ColumnItem } from "./columnChartGeometry";
import styles from "./ColumnChart.module.css";

type Props = { items: ColumnItem[]; ariaLabel: string };

export default function ColumnChart({ items, ariaLabel }: Props) {
  return (
    <ul className={styles.columns} aria-label={ariaLabel}>
      {getColumns(items).map((column) => (
        <li key={column.id} className={styles.column}>
          <strong className={styles.value}>{column.empty ? "" : column.value}</strong>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.bar} data-highlighted={column.highlighted} style={{ height: `${column.height}%` }} />
          </span>
          <span className={styles.label}>{column.label}</span>
        </li>
      ))}
    </ul>
  );
}
