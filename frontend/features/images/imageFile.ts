// Checks a picture before it is sent. The server repeats every check; this only gives a quick answer.
// No React and no styling here.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_LIMITS = "max 5 MB, JPEG or PNG only, up to 25 megapixels";
// Value of the "accept" attribute of the file input.
export const IMAGE_ACCEPT = "image/jpeg,image/png";

// How many bytes are needed to tell the two types apart.
export const HEADER_BYTES = 8;

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// The type comes from the first bytes of the file, not from its name or its declared type.
export function sniffImageType(header: Uint8Array): "jpeg" | "png" | null {
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return "jpeg";
  if (header.length >= PNG.length && PNG.every((byte, index) => header[index] === byte)) return "png";
  return null;
}

// The message to show, or null when the file may be sent.
export function imageFileError(size: number, header: Uint8Array): string | null {
  if (size <= 0) return `This file is empty (${IMAGE_LIMITS}).`;
  if (size > MAX_IMAGE_BYTES) return `This file is too big (${IMAGE_LIMITS}).`;
  if (!sniffImageType(header)) return `This file type is not allowed (${IMAGE_LIMITS}).`;
  return null;
}

export async function checkImageFile(file: File): Promise<string | null> {
  const header = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
  return imageFileError(file.size, header);
}
