const mongoose = require('mongoose');
const Product = require('../models/Product');
const { getStockStatus } = require('../models/Product');
const ApiError = require('../utils/ApiError');

const STATUS_FILTERS = ['in-stock', 'low-stock', 'out-of-stock'];
const SORT_FIELDS = ['name', 'quantity', 'price', 'createdAt', 'category'];

/** Escape user input before using it inside a RegExp. */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid product id: ${id}`);
  }
}

/**
 * GET /api/products
 * Query params (all optional):
 *   search   – matches name or SKU, case-insensitive
 *   category – exact category
 *   status   – in-stock | low-stock | out-of-stock
 *   sort     – name | quantity | price | createdAt | category (prefix "-" for descending)
 */
async function getProducts(req, res) {
  const { search, category, status, sort = '-createdAt' } = req.query;
  const filter = {};

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: pattern }, { sku: pattern }];
  }

  if (typeof category === 'string' && category.trim()) {
    filter.category = category.trim();
  }

  if (status !== undefined) {
    if (!STATUS_FILTERS.includes(status)) {
      throw new ApiError(400, `status must be one of: ${STATUS_FILTERS.join(', ')}`);
    }
    if (status === 'out-of-stock') filter.quantity = { $lte: 0 };
    if (status === 'low-stock') {
      filter.quantity = { $gt: 0 };
      filter.$expr = { $lte: ['$quantity', '$minimumStock'] };
    }
    if (status === 'in-stock') filter.$expr = { $gt: ['$quantity', '$minimumStock'] };
  }

  const sortField = String(sort).replace(/^-/, '');
  if (!SORT_FIELDS.includes(sortField)) {
    throw new ApiError(400, `sort must be one of: ${SORT_FIELDS.join(', ')}`);
  }
  const sortOrder = String(sort).startsWith('-') ? -1 : 1;

  const products = await Product.find(filter).sort({ [sortField]: sortOrder, _id: 1 });
  res.json({ success: true, count: products.length, data: products });
}

/** GET /api/products/stats – numbers for the dashboard. */
async function getStats(req, res) {
  const [totals] = await Product.aggregate([
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalUnits: { $sum: '$quantity' },
        inventoryValue: { $sum: { $multiply: ['$quantity', '$price'] } },
        outOfStock: { $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] } },
        lowStock: {
          $sum: {
            $cond: [
              {
                $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minimumStock'] }],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const byCategory = await Product.aggregate([
    {
      $group: {
        _id: '$category',
        products: { $sum: 1 },
        units: { $sum: '$quantity' },
        value: { $sum: { $multiply: ['$quantity', '$price'] } },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, category: '$_id', products: 1, units: 1, value: 1 } },
  ]);

  const needsRestock = await Product.find({
    $expr: { $lte: ['$quantity', '$minimumStock'] },
  })
    .sort({ quantity: 1, name: 1 })
    .limit(10);

  // The 8 products closest to (or below) their minimum level, ranked by
  // coverage = quantity / minimumStock. A minimum of 0 means "never low",
  // so those products are ranked last.
  const stockLevels = await Product.aggregate([
    {
      $addFields: {
        coverage: {
          $cond: [
            { $gt: ['$minimumStock', 0] },
            { $divide: ['$quantity', '$minimumStock'] },
            Number.MAX_SAFE_INTEGER,
          ],
        },
      },
    },
    { $sort: { coverage: 1, name: 1 } },
    { $limit: 8 },
    { $project: { _id: 0, id: { $toString: '$_id' }, name: 1, sku: 1, quantity: 1, minimumStock: 1 } },
  ]);

  const totalProducts = totals?.totalProducts ?? 0;
  const lowStock = totals?.lowStock ?? 0;
  const outOfStock = totals?.outOfStock ?? 0;

  res.json({
    success: true,
    data: {
      totalProducts,
      totalUnits: totals?.totalUnits ?? 0,
      inventoryValue: Math.round((totals?.inventoryValue ?? 0) * 100) / 100,
      inStock: totalProducts - lowStock - outOfStock,
      lowStock,
      outOfStock,
      byCategory,
      needsRestock,
      stockLevels: stockLevels.map((p) => ({
        ...p,
        status: getStockStatus(p.quantity, p.minimumStock),
      })),
    },
  });
}

/** GET /api/products/categories – distinct category names for filters. */
async function getCategories(req, res) {
  const categories = await Product.distinct('category');
  categories.sort((a, b) => a.localeCompare(b));
  res.json({ success: true, data: categories });
}

/** GET /api/products/:id */
async function getProductById(req, res) {
  assertValidId(req.params.id);
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: product });
}

/** POST /api/products */
async function createProduct(req, res) {
  const product = await Product.create(req.body);
  res.status(201).json({ success: true, message: 'Product created successfully', data: product });
}

/** PUT /api/products/:id – updates only the fields sent. */
async function updateProduct(req, res) {
  assertValidId(req.params.id);
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, message: 'Product updated successfully', data: product });
}

/**
 * PATCH /api/products/:id/stock – body { change: number }.
 * Adds or removes units atomically. The filter refuses the update if it
 * would make the quantity negative, so two clicks at once cannot oversell.
 */
async function adjustStock(req, res) {
  assertValidId(req.params.id);
  const { change } = req.body;

  const filter = { _id: req.params.id };
  if (change < 0) filter.quantity = { $gte: -change };

  const product = await Product.findOneAndUpdate(
    filter,
    { $inc: { quantity: change } },
    { returnDocument: 'after' }
  );

  if (!product) {
    const exists = await Product.exists({ _id: req.params.id });
    if (!exists) throw new ApiError(404, 'Product not found');
    throw new ApiError(400, 'Not enough stock to remove that many units');
  }

  res.json({ success: true, message: 'Stock updated', data: product });
}

/** DELETE /api/products/:id */
async function deleteProduct(req, res) {
  assertValidId(req.params.id);
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, message: 'Product deleted successfully', data: { id: product.id } });
}

module.exports = {
  getProducts,
  getStats,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  adjustStock,
  deleteProduct,
};
