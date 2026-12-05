/**
 * Spreadsheet programs run text that starts with = + - @ (or a tab/CR) as a formula. A malicious "name" could therefore attack whoever
 * opens the export. Such cells are prefixed with an apostrophe so they display as text.
 */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const COLUMNS = ['registration_id', 'install_id', 'full_name', 'university_name', 'university_number', 'consent_version', 'platform', 'app_version', 'created_at', 'updated_at'] as const;
export const EXPORT_SQL = `SELECT id AS registration_id, install_id, full_name, university_name, university_number, consent_version, platform, app_version, created_at, updated_at FROM registration ORDER BY created_at ASC, id ASC`;

/** UTF-8 with a byte-order mark so Excel opens Arabic, Chinese etc. correctly. */
export function toCsv(rows: Record<string, unknown>[]): string {
  return '\uFEFF' + [COLUMNS.join(','), ...rows.map(r => COLUMNS.map(c => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
}
