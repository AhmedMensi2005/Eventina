import styles from "./CompanyProfile.module.css";

type Props = {
  id: string;
  label: string;
  value: string;
  error?: string;
  type?: "text" | "email" | "url";
  autoFocus?: boolean;
  className?: string;
  // For a form that shows one message for all its fields: mark the field and point to that message.
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
};

export default function CompanyField({ id, label, value, error, type = "text", autoFocus, className = "", invalid, describedBy, onChange }: Props) {
  const errorId = `${id}-error`;

  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        className={styles.input}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error || invalid ? true : undefined}
        aria-describedby={error ? errorId : invalid ? describedBy : undefined}
      />
      {error && <span id={errorId} className={styles.error} role="alert">{error}</span>}
    </div>
  );
}
