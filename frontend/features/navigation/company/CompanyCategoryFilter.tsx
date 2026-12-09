import { COMPANY_CATEGORIES } from "@/features/admin/company/companyCategories";

type Props = { category: string; setCategory: (category: string) => void };

export default function CompanyCategoryFilter({ category, setCategory }: Props) {
  return (
    <label>Catégorie
      <select value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="">Toutes les catégories</option>
        {COMPANY_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
  );
}
