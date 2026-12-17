/**
 * Client-side validation for the product form. It mirrors the server rules
 * so users get instant feedback; the server still validates every request.
 */

export const EMPTY_PRODUCT = {
  name: '',
  sku: '',
  category: '',
  quantity: '',
  price: '',
  minimumStock: '5',
  supplier: '',
  description: '',
};

const SKU_PATTERN = /^[A-Z0-9-]{3,20}$/;

function checkNumber(raw, { label, integer }) {
  if (String(raw).trim() === '') return `${label} is required`;
  const value = Number(raw);
  if (!Number.isFinite(value)) return `${label} must be a number`;
  if (value < 0) return `${label} cannot be negative`;
  if (integer && !Number.isInteger(value)) return `${label} must be a whole number`;
  return null;
}

/** Returns an object of field -> message. Empty object means the form is valid. */
export function validateProductForm(values) {
  const errors = {};
  const name = values.name.trim();
  const sku = values.sku.trim().toUpperCase();
  const category = values.category.trim();

  if (!name) errors.name = 'Product name is required';
  else if (name.length < 2) errors.name = 'Product name must be at least 2 characters';
  else if (name.length > 100) errors.name = 'Product name cannot exceed 100 characters';

  if (!sku) errors.sku = 'SKU is required';
  else if (!SKU_PATTERN.test(sku)) errors.sku = 'SKU must be 3-20 characters: letters, numbers or hyphens';

  if (!category) errors.category = 'Category is required';
  else if (category.length > 50) errors.category = 'Category cannot exceed 50 characters';

  const quantityError = checkNumber(values.quantity, { label: 'Quantity', integer: true });
  if (quantityError) errors.quantity = quantityError;

  const priceError = checkNumber(values.price, { label: 'Price', integer: false });
  if (priceError) errors.price = priceError;

  const minError = checkNumber(values.minimumStock, { label: 'Minimum stock', integer: true });
  if (minError) errors.minimumStock = minError;

  if (values.supplier.length > 100) errors.supplier = 'Supplier cannot exceed 100 characters';
  if (values.description.length > 500) errors.description = 'Description cannot exceed 500 characters';

  return errors;
}

/** Converts form strings into the JSON shape the API expects. */
export function toProductPayload(values) {
  return {
    name: values.name.trim(),
    sku: values.sku.trim().toUpperCase(),
    category: values.category.trim(),
    quantity: Number(values.quantity),
    price: Number(values.price),
    minimumStock: Number(values.minimumStock),
    supplier: values.supplier.trim(),
    description: values.description.trim(),
  };
}

/** Converts a product from the API into form strings. */
export function toFormValues(product) {
  return {
    name: product.name ?? '',
    sku: product.sku ?? '',
    category: product.category ?? '',
    quantity: String(product.quantity ?? ''),
    price: String(product.price ?? ''),
    minimumStock: String(product.minimumStock ?? 5),
    supplier: product.supplier ?? '',
    description: product.description ?? '',
  };
}
