// Lightweight slugify with accent strip
export function toSlug(input) {
  return String(input)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-') // non-alnum → dash
    .replace(/^-+|-+$/g, '') // trim dashes
    .replace(/-{2,}/g, '-'); // collapse
}
