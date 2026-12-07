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
  const { points, yTicks, xTicks, empty } = getLineChartGeometry(data);
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = points.length > 0 ? `${points[0].x},100 ${line} ${points[points.length - 1].x},100` : "";

  return (
    <figure className={styles.chart} aria-label={ariaLabel}>
      <div className={styles.yAxis} aria-hidden="true">
        {yTicks.map((tick) => <span key={tick}>{formatValue(tick)}</span>)}
      </div>

      <div className={styles.plot}>
        {/* The line stretches with the container; its thickness does not. */}
        <svg className={styles.svg} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100" className={styles.gridLine} />
          {!empty && <polygon points={area} className={styles.area} />}
          {!empty && <polyline points={line} className={styles.line} />}
        </svg>
        {!empty && points.map((point, index) => (
          <span
            key={index}
            className={styles.point}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            data-edge={point.x < 20 ? "start" : point.x > 80 ? "end" : "middle"}
            data-single={points.length === 1}
            tabIndex={0}
            role="img"
            aria-label={`${point.label}: ${formatValue(point.value)}`}
          >
            <span className={styles.tooltip} aria-hidden="true">
              <strong>{formatValue(point.value)}</strong> {point.label}
            </span>
          </span>
        ))}
        {empty && <p className={styles.empty}>{emptyMessage}</p>}
      </div>

      <div className={styles.xAxis} aria-hidden="true">
        {xTicks.map((index) => (
          <span
            key={index}
            className={styles.xTick}
            style={{ left: `${points[index].x}%`, transform: `translateX(-${points[index].x}%)` }}
          >
            {points[index].label}
          </span>
        ))}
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
