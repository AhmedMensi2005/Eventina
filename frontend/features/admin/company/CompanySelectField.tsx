import styles from "./CompanyProfile.module.css";

type Option = { value: string; label: string };

type Props = {
  id: string;
  label: string;
  value: string;
  options: readonly Option[];
  emptyLabel: string;
  error?: string;
  onChange: (value: string) => void;
};

export default function CompanySelectField({ id, label, value, options, emptyLabel, error, onChange }: Props) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className={styles.input}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <span id={errorId} className={styles.error} role="alert">{error}</span>}
    </div>
  );
}
