const express = require('express');
const {
  getProducts,
  getStats,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  adjustStock,
  deleteProduct,
} = require('../controllers/productController');
const { validateProduct, validateStockChange } = require('../middleware/validateProduct');

const router = express.Router();

// Fixed paths must come before "/:id", otherwise "stats" would be read as an id.
router.get('/stats', getStats);
router.get('/categories', getCategories);

router.route('/').get(getProducts).post(validateProduct(), createProduct);

router
  .route('/:id')
  .get(getProductById)
  .put(validateProduct({ partial: true }), updateProduct)
  .delete(deleteProduct);

router.patch('/:id/stock', validateStockChange, adjustStock);

module.exports = router;
