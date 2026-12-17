const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/** Any request that matched no route ends up here. */
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error handler. Every error thrown in a route or controller
 * (Express 5 forwards rejected promises automatically) is turned into a
 * consistent JSON shape: { success: false, message, errors? }.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.fromEntries(
      Object.entries(err.errors).map(([field, detail]) => [field, detail.message])
    );
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    errors = undefined;
  } else if (err.code === 11000) {
    // Duplicate key from a unique index (e.g. SKU).
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const label = field === 'sku' ? 'SKU' : field;
    statusCode = 409;
    message = `A product with this ${label} already exists`;
    errors = { [field]: `This ${label} is already used by another product` };
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
    errors = undefined;
  }

  if (statusCode >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Internal server error';
  }

  const body = { success: false, message };
  if (errors && statusCode < 500) body.errors = errors;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
