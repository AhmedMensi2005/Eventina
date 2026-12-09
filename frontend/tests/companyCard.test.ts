import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCompany } from "../features/admin/company/companyForm";
import { COMPANY_CATEGORIES, categoryLabel } from "../features/admin/company/companyCategories";
import {
  BANNER_TONES,
  TILE_TONES,
  bannerTone,
  companyInitial,
  eventsLabel,
  filterCompanies,
  getCompanyEventStats,
  logoToShow,
  tileTone,
} from "../features/navigation/company/companyCardData";
import type { Event } from "../types/event";

const event = (companyId: number | null, categorie: string) => ({ companyId, categorie }) as Event;

test("company card: the default tile shows the first letter in capitals", () => {
  assert.equal(companyInitial("acme Events"), "A");
  assert.equal(companyInitial("  studio Lumen"), "S");
  assert.equal(companyInitial("élan"), "É");
  assert.equal(companyInitial("   "), "?");
});

test("company card: the tile colour is stable and always one of the palette colours", () => {
  assert.equal(tileTone(7, "Acme Events"), tileTone(7, "Acme Events"));
  assert.equal(tileTone(7, "Acme Events"), tileTone(7, "  acme events "));
  assert.equal(bannerTone(7, "Acme Events"), bannerTone(7, "Acme Events"));
  const tones = new Set<number>();
  for (let id = 1; id <= 200; id += 1) {
    const tone = tileTone(id, `Company ${id}`);
    assert.ok(Number.isInteger(tone) && tone >= 0 && tone < TILE_TONES);
    const banner = bannerTone(id, `Company ${id}`);
    assert.ok(banner >= 0 && banner < BANNER_TONES);
    tones.add(tone);
  }
  assert.equal(tones.size, TILE_TONES);
});

test("company card: the logo is shown when the company has one", () => {
  assert.equal(logoToShow("https://cdn.test/logo.png", null), "https://cdn.test/logo.png");
  assert.equal(logoToShow("  https://cdn.test/logo.png ", null), "https://cdn.test/logo.png");
});

test("company card: no logo, or a logo that failed to load, falls back to the initial", () => {
  assert.equal(logoToShow(null, null), null);
  assert.equal(logoToShow(undefined, null), null);
  assert.equal(logoToShow("   ", null), null);
  assert.equal(logoToShow("https://cdn.test/broken.png", "https://cdn.test/broken.png"), null);
  // A new address is tried again.
  assert.equal(logoToShow("https://cdn.test/new.png", "https://cdn.test/broken.png"), "https://cdn.test/new.png");
});

test("company card: the events label is singular or plural", () => {
  assert.equal(eventsLabel(0), "Aucun événement");
  assert.equal(eventsLabel(1), "1 événement");
  assert.equal(eventsLabel(2), "2 événements");
  assert.equal(eventsLabel(12), "12 événements");
});

test("company card: the events count is the number of public events of each company", () => {
  const stats = getCompanyEventStats([event(1, "Culture"), event(1, "Technologie"), event(2, ""), event(null, "Culture")]);
  assert.deepEqual(stats.get(1), { count: 2 });
  assert.deepEqual(stats.get(2), { count: 1 });
  assert.equal(stats.get(3), undefined); // no event: "Aucun événement"
});

const companies = [
  { id: 1, name: "Alpha Labs", category: "STARTUP" as const },
  { id: 2, name: "Alpha Club", category: "CLUB" as const },
  { id: 3, name: "Beta Corp", category: "ENTREPRISE" as const },
  { id: 4, name: "Old Alpha", category: null },
  { id: 5, name: "Legacy" },
];
const ids = (list: { id: number }[]) => list.map((company) => company.id);

test("company directory: no filter keeps every company, including those without category", () => {
  assert.deepEqual(ids(filterCompanies(companies, "", "")), [1, 2, 3, 4, 5]);
});

test("company directory: the category filter keeps only companies with that category", () => {
  assert.deepEqual(ids(filterCompanies(companies, "", "CLUB")), [2]);
  assert.deepEqual(ids(filterCompanies(companies, "", "ASSOCIATION")), []);
});

test("company directory: the name search works alone and combined with the category", () => {
  assert.deepEqual(ids(filterCompanies(companies, "alpha", "")), [1, 2, 4]);
  assert.deepEqual(ids(filterCompanies(companies, "alpha", "STARTUP")), [1]);
  assert.deepEqual(ids(filterCompanies(companies, "beta", "CLUB")), []);
});

test("company card: the pill shows the label of the category, and nothing without a category", () => {
  assert.equal(categoryLabel("STARTUP"), "Startup");
  assert.equal(categoryLabel("CLUB"), "Club");
  assert.equal(categoryLabel("ENTREPRISE"), "Entreprise");
  assert.equal(categoryLabel("ASSOCIATION"), "Association");
  assert.equal(categoryLabel(null), null);
  assert.equal(categoryLabel(undefined), null);
  assert.equal(categoryLabel("UNKNOWN"), null);
});

test("company category form: optional, only the four values are accepted", () => {
  const base = { name: "Acme", email: "a@acme.test" };
  assert.deepEqual(validateCompany(base), {});
  assert.deepEqual(validateCompany({ ...base, category: "" }), {});
  for (const category of COMPANY_CATEGORIES) assert.deepEqual(validateCompany({ ...base, category: category.value }), {});
  assert.deepEqual(validateCompany({ ...base, category: "SCHOOL" }), { category: "Choose a category from the list" });
});

test("company logo form: empty is allowed, only http and https addresses are accepted", () => {
  const base = { name: "Acme", email: "a@acme.test" };
  assert.deepEqual(validateCompany(base), {});
  assert.deepEqual(validateCompany({ ...base, logoUrl: "   " }), {});
  assert.deepEqual(validateCompany({ ...base, logoUrl: " HTTPS://cdn.test/a.png " }), {});
  assert.deepEqual(validateCompany({ ...base, logoUrl: "http://cdn.test/a.png" }), {});
  for (const logoUrl of ["javascript:alert(1)", "data:image/png;base64,AA", "ftp://x.test/a.png", "cdn.test/a.png", "https://a b"]) {
    assert.deepEqual(validateCompany({ ...base, logoUrl }),
      { logoUrl: "L’adresse du logo doit commencer par http:// ou https://" }, logoUrl);
  }
  assert.deepEqual(validateCompany({ ...base, logoUrl: `https://x.test/${"a".repeat(2048)}` }),
    { logoUrl: "L’adresse du logo doit contenir au plus 2048 caractères" });
});
