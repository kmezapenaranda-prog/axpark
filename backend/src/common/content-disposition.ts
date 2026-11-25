/** Cabecera de descarga con un nombre de archivo seguro (solo letras, números, guiones y punto). */
export function attachment(filename: string): string {
  const safe = filename.replace(/[^A-Za-z0-9._-]/g, '_');
  return `attachment; filename="${safe}"`;
}
