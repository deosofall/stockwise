const ApiError = require('../utils/ApiError');

const ALLOWED_FIELDS = [
  'name',
  'sku',
  'category',
  'quantity',
  'price',
  'minimumStock',
  'supplier',
  'description',
];
const REQUIRED_FIELDS = ['name', 'sku', 'category', 'quantity', 'price'];

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

const isNonNegativeNumber = (value) =>
  typeof value === 'number' ? Number.isFinite(value) && value >= 0 : false;

/**
 * Validates the request body before it reaches the controller.
 * Mongoose validates again on save; this layer gives clear, field-level
 * messages early and strips fields the client is not allowed to set
 * (for example _id, createdAt or status).
 *
 * @param {{ partial?: boolean }} options partial=true for updates, where
 *   only the fields being changed are sent.
 */
function validateProduct({ partial = false } = {}) {
  return (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return next(new ApiError(400, 'Request body must be a JSON object'));
    }

    // Keep only known fields.
    const data = {};
    for (const field of ALLOWED_FIELDS) {
      if (body[field] !== undefined) data[field] = body[field];
    }

    if (partial && Object.keys(data).length === 0) {
      return next(new ApiError(400, 'Provide at least one field to update'));
    }

    const errors = {};

    if (!partial) {
      for (const field of REQUIRED_FIELDS) {
        if (isBlank(data[field])) errors[field] = `${field} is required`;
      }
    }

    for (const field of ['name', 'sku', 'category', 'supplier', 'description']) {
      if (data[field] !== undefined && typeof data[field] !== 'string') {
        errors[field] = `${field} must be text`;
      }
    }

    if (partial) {
      for (const field of ['name', 'sku', 'category']) {
        if (data[field] !== undefined && isBlank(data[field])) {
          errors[field] = `${field} cannot be empty`;
        }
      }
    }

    // Numbers must arrive as JSON numbers, not strings like "10" or "abc".
    for (const field of ['quantity', 'price', 'minimumStock']) {
      const value = data[field];
      if (value === undefined || errors[field]) continue;
      if (!isNonNegativeNumber(value)) {
        errors[field] = `${field} must be a number greater than or equal to 0`;
      } else if (field !== 'price' && !Number.isInteger(value)) {
        errors[field] = `${field} must be a whole number`;
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(new ApiError(400, 'Validation failed', errors));
    }

    req.body = data;
    return next();
  };
}

/** Validates PATCH /:id/stock bodies: { change: <non-zero integer> }. */
function validateStockChange(req, res, next) {
  const change = req.body?.change;
  if (typeof change !== 'number' || !Number.isInteger(change) || change === 0) {
    return next(
      new ApiError(400, 'Validation failed', {
        change: 'change must be a non-zero whole number (positive to add, negative to remove)',
      })
    );
  }
  return next();
}

module.exports = { validateProduct, validateStockChange };
