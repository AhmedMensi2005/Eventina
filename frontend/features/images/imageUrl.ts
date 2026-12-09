// Turns the address given by the backend into one the browser can load. No React here.

// Same base as the API client: the pictures are served by the backend.
const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ?? "";

const IMAGE_PATH = "/api/images/";
const WEB_ADDRESS = /^https?:\/\/\S+$/i;

// Uploaded pictures come as "/api/images/..."; older company logos are full http(s) addresses.
// Anything else is not shown.
export function imageSrc(address: string | null | undefined, base: string = API_BASE): string | null {
  const value = address?.trim();
  if (!value) return null;
  if (value.startsWith(IMAGE_PATH)) return `${base}${value}`;
  return WEB_ADDRESS.test(value) ? value : null;
}

// The picture to display, or null when the initials must be shown instead.
// failedSrc is the address that could not be loaded.
export function pictureToShow(address: string | null | undefined, failedSrc: string | null, base?: string) {
  const src = imageSrc(address, base);
  return src && src !== failedSrc ? src : null;
}
