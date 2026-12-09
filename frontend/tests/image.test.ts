import assert from "node:assert/strict";
import { test } from "node:test";
import { chipInitials } from "../features/navigation/session/accountChipData";
import { logoToShow } from "../features/navigation/company/companyCardData";
import { IMAGE_ACCEPT, IMAGE_LIMITS, MAX_IMAGE_BYTES, imageFileError, sniffImageType } from "../features/images/imageFile";
import { imageSrc, pictureToShow } from "../features/images/imageUrl";

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GIF = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0]);
const SVG = new TextEncoder().encode("<svg xmlns");

test("image file: the type comes from the first bytes", () => {
  assert.equal(sniffImageType(JPEG), "jpeg");
  assert.equal(sniffImageType(PNG), "png");
  for (const other of [GIF, WEBP, SVG, new Uint8Array(), Uint8Array.from([0xff, 0xd8])]) {
    assert.equal(sniffImageType(other), null);
  }
});

test("image file: JPEG and PNG up to 5 MB are accepted", () => {
  assert.equal(imageFileError(1024, JPEG), null);
  assert.equal(imageFileError(MAX_IMAGE_BYTES, PNG), null);
  assert.equal(IMAGE_ACCEPT, "image/jpeg,image/png");
});

test("image file: too big, empty or another type is refused with the limits in the message", () => {
  assert.match(imageFileError(MAX_IMAGE_BYTES + 1, PNG) ?? "", /too big/);
  assert.match(imageFileError(0, PNG) ?? "", /empty/);
  for (const header of [GIF, WEBP, SVG]) assert.match(imageFileError(100, header) ?? "", /not allowed/);
  assert.equal(IMAGE_LIMITS, "max 5 MB, JPEG or PNG only, up to 25 megapixels");
  assert.ok((imageFileError(100, GIF) ?? "").includes(IMAGE_LIMITS));
});

test("image url: an uploaded picture gets the API base, an older address stays as it is", () => {
  assert.equal(imageSrc("/api/images/avatars/abc", "/api/backend"), "/api/backend/api/images/avatars/abc");
  assert.equal(imageSrc("/api/images/logos/abc", ""), "/api/images/logos/abc");
  assert.equal(imageSrc("  https://cdn.test/logo.png ", "/api/backend"), "https://cdn.test/logo.png");
});

test("image url: empty or unsafe addresses are not shown", () => {
  for (const address of [null, undefined, "", "   ", "javascript:alert(1)", "data:image/png;base64,AA", "/other/path", "cdn.test/a.png"]) {
    assert.equal(imageSrc(address, "/api/backend"), null, String(address));
  }
});

test("picture: no address, or an address that failed to load, falls back to the initials", () => {
  assert.equal(pictureToShow(null, null, ""), null);
  assert.equal(pictureToShow("/api/images/avatars/a", null, ""), "/api/images/avatars/a");
  assert.equal(pictureToShow("/api/images/avatars/a", "/api/images/avatars/a", ""), null);
  // A new picture is tried again after a failure of the old one.
  assert.equal(pictureToShow("/api/images/avatars/b", "/api/images/avatars/a", ""), "/api/images/avatars/b");
});

test("logo: an uploaded logo and an older address both display, with the initial as fallback", () => {
  assert.equal(logoToShow("https://cdn.test/old.png", null), "https://cdn.test/old.png");
  assert.equal(logoToShow(null, null), null);
  assert.equal(logoToShow("https://cdn.test/old.png", "https://cdn.test/old.png"), null);
});

test("navbar chip: the initials are shown when there is no picture", () => {
  assert.equal(chipInitials({ firstName: "Amel", lastName: "ben salah" }), "AB");
  assert.equal(chipInitials({ firstName: " ", lastName: "" }), "?");
});
