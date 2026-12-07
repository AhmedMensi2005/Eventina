import styles from "./NextEventBanner.module.css";

type Props = { days: string; hours: string; minutes: string };

export default function Countdown({ days, hours, minutes }: Props) {
  const parts = [
    { unit: "days", value: days },
    { unit: "hours", value: hours },
    { unit: "min", value: minutes },
  ];

  return (
    <div className={styles.countdown} role="group" aria-label="Time left before the event">
      {parts.map((part) => (
        <div key={part.unit} className={styles.box}>
          <span className={styles.number}>{part.value}</span>
          <span className={styles.label}>{part.unit}</span>
        </div>
      ))}
    </div>
  );
}
