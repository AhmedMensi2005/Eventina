import styles from "./CompanyProfile.module.css";

type Props = {
  id: string;
  label: string;
  value: string;
  error?: string;
  type?: "text" | "email";
  autoFocus?: boolean;
  onChange: (value: string) => void;
};

export default function CompanyField({ id, label, value, error, type = "text", autoFocus, onChange }: Props) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        className={styles.input}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <span id={errorId} className={styles.error} role="alert">{error}</span>}
    </div>
  );
}
