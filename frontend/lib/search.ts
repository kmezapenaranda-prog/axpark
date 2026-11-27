/** Texto sin tildes, en minúsculas y sin espacios de sobra: "  León " → "leon". */
export function normalize(text: string | number | null | undefined): string {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * ¿Coincide alguno de los campos con lo que se escribió? Ignora tildes y mayúsculas,
 * y cada palabra puede estar en cualquier campo: "leo 1090" encuentra a León con
 * documento 1090…
 */
export function matchesSearch(query: string, fields: (string | number | null | undefined)[]): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fields.map(normalize).join(" ");
  return words.every((w) => haystack.includes(w));
}
