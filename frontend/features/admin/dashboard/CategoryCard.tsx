import BarList from "@/components/shared/charts/BarList/BarList";
import CardHeading from "./CardHeading";
import type { CategoryCount } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

export default function CategoryCard({ categories }: { categories: CategoryCount[] }) {
  return (
    <section className={styles.card}>
      <CardHeading title="Events by category" caption="What your company organises most" />
      <BarList
        items={categories.map((category) => ({ id: category.name, label: category.name, value: category.count }))}
        ariaLabel="Number of events per category"
        emptyMessage=""
        minRows={5}
        color="var(--color-highlight)"
      />
    </section>
  );
}
