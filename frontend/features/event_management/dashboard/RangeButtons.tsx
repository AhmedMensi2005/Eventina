import type { RegistrationRange } from "./dashboard.types";
import styles from "./Dashboard.module.css";

type Props = { value: RegistrationRange; onChange: (range: RegistrationRange) => void };

const options: { value: RegistrationRange; label: string }[] = [
  { value: "lastDay", label: "Last day" },
  { value: "last7Days", label: "Last 7 days" },
  { value: "lastMonth", label: "Last month" },
];

export default function RangeButtons({ value, onChange }: Props) {
  return (
    <div className={styles.filters} role="group" aria-label="Time range">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`${styles.control} ${styles.rangeButton}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
