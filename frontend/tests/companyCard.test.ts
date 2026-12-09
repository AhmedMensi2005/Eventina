import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCompany } from "../features/admin/company/companyForm";
import {
  BANNER_TONES,
  TILE_TONES,
  bannerTone,
  companyInitial,
  eventsLabel,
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

test("company card: count and dominant category come from the public events of each company", () => {
  const stats = getCompanyEventStats([
    event(1, "Culture"), event(1, "Technologie"), event(1, "Technologie"),
    event(2, "Formation"), event(2, "Culture"),
    event(3, ""), event(null, "Culture"),
  ]);
  assert.deepEqual(stats.get(1), { count: 3, category: "Technologie" });
  assert.deepEqual(stats.get(2), { count: 2, category: "Culture" }); // tie: alphabetical order
  assert.deepEqual(stats.get(3), { count: 1, category: null });
  assert.equal(stats.get(4), undefined); // no event: no pill, "Aucun événement"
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
