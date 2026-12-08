import type { Event } from "@/types/event";

type Props = {
  categories: string[];
  category: string;
  date: string;
  setCategory: (value: string) => void;
  setDate: (value: string) => void;
};

export function getPublicEventCategories(events: Event[]) {
  return Array.from(new Set(events.map((event) => event.categorie).filter(Boolean))).sort();
}

export function matchesPublicEventFilters(event: Event, category: string, date: string, now: Date | null) {
  const start = new Date(event.startsAt);
  return (!category || category === event.categorie) && (
    !date
    || (now !== null && date === "upcoming" && start >= now)
    || (now !== null && date === "month" && start.getMonth() === now.getMonth() && start.getFullYear() === now.getFullYear())
  );
}

export function PublicEventCategoryFilter({ categories, category, setCategory }: Pick<Props, "categories" | "category" | "setCategory">) {
  return (
    <label>Catégorie
      <select value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="">Toutes les catégories</option>
        {categories.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
  );
}

export default function PublicEventFilters({ categories, category, date, setCategory, setDate }: Props) {
  return (
    <>
      <PublicEventCategoryFilter {...{ categories, category, setCategory }} />
      <label>Date
        <select value={date} onChange={(event) => setDate(event.target.value)}>
          <option value="">Toutes les dates</option>
          <option value="upcoming">À venir</option>
          <option value="month">Ce mois-ci</option>
        </select>
      </label>
    </>
  );
}
