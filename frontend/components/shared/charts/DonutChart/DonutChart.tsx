import { getDonutBackground, type DonutSlice } from "./donutChartGeometry";
import styles from "./DonutChart.module.css";

export type DonutSegment = DonutSlice & { id: string; label: string; displayValue: string };

type Props = {
  segments: DonutSegment[];
  ariaLabel: string;
  centerValue: string;
  centerLabel: string;
  swatchBorder?: boolean;
};

export default function DonutChart({ segments, ariaLabel, centerValue, centerLabel, swatchBorder = false }: Props) {
  return (
    <div className={styles.donut}>
      <div
        className={styles.ring}
        style={{ background: getDonutBackground(segments, "var(--color-surface-alt)") }}
        role="img"
        aria-label={ariaLabel}
      >
        <div className={styles.hole}>
          <span className={styles.centerValue}>{centerValue}</span>
          <span className={styles.centerLabel}>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend} data-swatch-border={swatchBorder || undefined}>
        {segments.map((segment) => (
          <li key={segment.id} className={styles.item}>
            <span className={styles.swatch} style={{ background: segment.color }} aria-hidden="true" />
            <span className={styles.label}>{segment.label}</span>
            <strong>{segment.displayValue}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
