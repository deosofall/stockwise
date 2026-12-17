const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'sku', label: 'SKU' },
  { key: 'category', label: 'Category' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'minimumStock', label: 'Minimum stock' },
  { key: 'price', label: 'Price' },
  { key: 'status', label: 'Status' },
];

/**
 * Make one value safe to put in a CSV cell:
 * - Text starting with = + - or @ would run as a formula in Excel, so it gets
 *   a leading apostrophe, which makes Excel treat it as text.
 * - Values containing a comma, quote or line break are wrapped in quotes,
 *   with any quotes inside doubled.
 */
export function csvField(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** Build CSV text: one header row, then one row per product. */
export function buildCsv(products) {
  const header = COLUMNS.map((c) => c.label).join(',');
  const rows = products.map((p) => COLUMNS.map((c) => csvField(p[c.key])).join(','));
  return [header, ...rows].join('\r\n');
}

/** Download `text` as a file, using a temporary object URL (no packages needed). */
export function downloadCsv(text, filename) {
  // The leading \uFEFF (byte order mark) tells Excel the file is UTF-8, so
  // characters such as ₹ or é in product names are shown correctly.
  const blob = new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
