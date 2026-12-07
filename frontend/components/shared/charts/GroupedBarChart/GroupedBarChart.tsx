import { getGroupedBars, type GroupedBarGroup } from "./groupedBarGeometry";
import styles from "./GroupedBarChart.module.css";

type Series = { label: string; color: string };

type Props = {
  groups: GroupedBarGroup[];
  series: [Series, Series];
  ariaLabel: string;
  labelHeading: string;
  minGroups?: number;
};

export default function GroupedBarChart({ groups, series, ariaLabel, labelHeading, minGroups = 0 }: Props) {
  const bars = getGroupedBars(groups);
  const placeholders = Array.from({ length: Math.max(minGroups - bars.length, 0) }, (_, index) => `placeholder-${index}`);

  return (
    <figure className={styles.chart} aria-label={ariaLabel}>
      <ul className={styles.legend} aria-hidden="true">
        {series.map((item) => (
          <li key={item.label} className={styles.legendItem}>
            <span className={styles.swatch} style={{ background: item.color }} />
            {item.label}
          </li>
        ))}
      </ul>

      <div className={styles.groups} aria-hidden="true">
        {bars.map((group) => (
          <div key={group.id} className={styles.group}>
            <div className={styles.plot}>
              <span className={styles.caption}>{group.caption}</span>
              <div className={styles.bars}>
                {group.heights.map((height, index) => (
                  <span
                    key={series[index].label}
                    className={styles.bar}
                    style={{ height: `${height}%`, background: series[index].color }}
                    title={`${series[index].label}: ${group.values[index]}`}
                  />
                ))}
              </div>
            </div>
            <span className={styles.label}>{group.label}</span>
          </div>
        ))}
        {placeholders.map((key) => (
          <div key={key} className={styles.group}>
            <div className={styles.plot} />
            <span className={styles.label}>—</span>
          </div>
        ))}
      </div>

      {/* The same figures for screen readers. */}
      <table className={styles.hidden}>
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th scope="col">{labelHeading}</th>
            {series.map((item) => <th key={item.label} scope="col">{item.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <tr key={group.id}>
              <th scope="row">{group.label}</th>
              <td>{group.values[0]}</td>
              <td>{group.values[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
