import shared from "../company/CompanyProfile.module.css";

// Label and value lines of an information card.
export default function DetailList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className={shared.details}>
      {rows.map((row) => (
        <div key={row.label} className={shared.line}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
