const NON_ALPHANUMERIC_OR_HYPHEN = /[^a-z0-9-]/g;
const MULTI_HYPHEN = /-+/g;

/**
 * Converts an input string into a URL-safe slug.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(NON_ALPHANUMERIC_OR_HYPHEN, "")
    .replace(MULTI_HYPHEN, "-")
    .slice(0, 50)
    .replace(/^-|-$/g, "");
}

/**
 * Builds a deterministic variant slug with numeric suffix.
 */
export function withSlugSuffix(baseSlug: string, index: number): string {
  if (index === 0) {
    return baseSlug;
  }

  const suffix = `-${index + 1}`;
  const trimmedBase = baseSlug.slice(0, Math.max(1, 50 - suffix.length));
  return `${trimmedBase}${suffix}`;
}
