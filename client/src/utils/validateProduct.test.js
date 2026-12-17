import { describe, expect, test } from 'vitest';
import { EMPTY_PRODUCT, toFormValues, toProductPayload, validateProductForm } from './validateProduct';

const valid = {
  ...EMPTY_PRODUCT,
  name: 'Keyboard',
  sku: 'kb-01',
  category: 'Electronics',
  quantity: '10',
  price: '499.5',
  minimumStock: '3',
};

describe('validateProductForm', () => {
  test('accepts a valid product', () => {
    expect(validateProductForm(valid)).toEqual({});
  });

  test('requires name, SKU, category, quantity and price', () => {
    const errors = validateProductForm({ ...EMPTY_PRODUCT, minimumStock: '' });
    expect(Object.keys(errors).sort()).toEqual(
      ['category', 'minimumStock', 'name', 'price', 'quantity', 'sku'].sort()
    );
  });

  test('rejects negative, non-numeric and decimal quantities', () => {
    expect(validateProductForm({ ...valid, quantity: '-1' }).quantity).toMatch(/negative/);
    expect(validateProductForm({ ...valid, quantity: 'abc' }).quantity).toMatch(/number/);
    expect(validateProductForm({ ...valid, quantity: '2.5' }).quantity).toMatch(/whole/);
  });

  test('allows decimal prices but not negative ones', () => {
    expect(validateProductForm({ ...valid, price: '19.99' }).price).toBeUndefined();
    expect(validateProductForm({ ...valid, price: '-1' }).price).toMatch(/negative/);
  });

  test('checks the SKU format', () => {
    expect(validateProductForm({ ...valid, sku: 'ab' }).sku).toBeDefined();
    expect(validateProductForm({ ...valid, sku: 'has space' }).sku).toBeDefined();
  });
});

describe('payload conversion', () => {
  test('trims text, uppercases SKU and converts numbers', () => {
    expect(toProductPayload({ ...valid, name: '  Keyboard  ' })).toEqual({
      name: 'Keyboard',
      sku: 'KB-01',
      category: 'Electronics',
      quantity: 10,
      price: 499.5,
      minimumStock: 3,
      supplier: '',
      description: '',
    });
  });

  test('round-trips through form values', () => {
    const payload = toProductPayload(valid);
    expect(toProductPayload(toFormValues(payload))).toEqual(payload);
  });
});
