import { getLineChartGeometry, type LineChartPoint } from "./lineChartGeometry";
import styles from "./LineChart.module.css";

type Props = {
  data: LineChartPoint[];
  ariaLabel: string;
  emptyMessage: string;
  labelHeading: string;
  valueHeading: string;
  formatValue?: (value: number) => string;
};

export default function LineChart({ data, ariaLabel, emptyMessage, labelHeading, valueHeading, formatValue = String }: Props) {
  if (data.length === 0) return <p className={styles.empty}>{emptyMessage}</p>;

  const { points, max } = getLineChartGeometry(data);
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <figure className={styles.chart} aria-label={ariaLabel}>
      <span className={styles.axis} aria-hidden="true">{formatValue(max)}</span>

      <div className={styles.frame}>
        <div className={styles.plot}>
          {/* The line stretches with the container; its thickness does not. */}
          <svg className={styles.svg} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H100M0 50H100M0 100H100" className={styles.gridLine} />
            <polyline points={line} className={styles.line} />
          </svg>
          {points.map((point, index) => (
            <span
              key={index}
              className={styles.point}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              data-edge={point.x < 20 ? "start" : point.x > 80 ? "end" : "middle"}
              tabIndex={0}
              role="img"
              aria-label={`${point.label}: ${formatValue(point.value)}`}
            >
              <span className={styles.tooltip} aria-hidden="true">
                <strong>{formatValue(point.value)}</strong> {point.label}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className={styles.labels} data-single={points.length === 1} aria-hidden="true">
        <span>{points[0].label}</span>
        {points.length > 1 && <span>{points[points.length - 1].label}</span>}
      </div>

      <table className={styles.hidden}>
        <caption>{ariaLabel}</caption>
        <thead>
          <tr><th scope="col">{labelHeading}</th><th scope="col">{valueHeading}</th></tr>
        </thead>
        <tbody>
          {points.map((point, index) => (
            <tr key={index}><th scope="row">{point.label}</th><td>{formatValue(point.value)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
