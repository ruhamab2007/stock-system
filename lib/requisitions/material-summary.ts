/** Pure helpers (client-safe): how a request's materials are summarised where its subject used to show. */
export const summaryLimit = 3;

export function summarizeMaterials(names: readonly (string | null | undefined)[], limit = summaryLimit) {
  const all = names.map((name) => name?.trim()).filter((name): name is string => Boolean(name));
  return {
    text: all.slice(0, limit).join(", "),
    more: Math.max(0, all.length - limit),
    full: all.join(", "),
  };
}

/** One-line plain text, e.g. "A, B, C และอีก 2 รายการ". Empty string when the request has no lines. */
export function materialsLine(names: readonly (string | null | undefined)[]) {
  const { text, more } = summarizeMaterials(names);
  return more ? `${text} และอีก ${more} รายการ` : text;
}
