import { describe, expect, test } from 'vitest';
import { buildCsv, csvField } from './exportCsv';

const product = {
  name: 'Standing Desk',
  sku: 'FURN-DK-02',
  category: 'Furniture',
  quantity: 2,
  minimumStock: 2,
  price: 18999,
  status: 'Low Stock',
  supplier: 'ComfortWorks',
};
const HEADER = 'Name,SKU,Category,Quantity,Minimum stock,Price,Status';

describe('csvField', () => {
  test('leaves plain text and numbers unchanged', () => {
    expect(csvField('Monitor')).toBe('Monitor');
    expect(csvField(0)).toBe('0');
    expect(csvField(-5)).toBe('-5');
  });

  test('quotes commas, quotes and line breaks', () => {
    expect(csvField('Cable, USB')).toBe('"Cable, USB"');
    expect(csvField('John "Doe" Smith')).toBe('"John ""Doe"" Smith"');
    expect(csvField('two\nlines')).toBe('"two\nlines"');
  });

  test('turns missing values into an empty cell', () => {
    expect(csvField(null)).toBe('');
    expect(csvField(undefined)).toBe('');
  });

  test('stops Excel from running text as a formula', () => {
    expect(csvField('=1+1')).toBe("'=1+1");
    expect(csvField('@SUM(A1,A2)')).toBe('"\'@SUM(A1,A2)"');
  });
});

describe('buildCsv', () => {
  test('writes the header and one row per product, with only the chosen columns', () => {
    expect(buildCsv([product])).toBe(`${HEADER}\r\nStanding Desk,FURN-DK-02,Furniture,2,2,18999,Low Stock`);
  });

  test('writes only the header for an empty list', () => {
    expect(buildCsv([])).toBe(HEADER);
  });
});
