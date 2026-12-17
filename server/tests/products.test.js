/**
 * API tests: run the real Express app against a throwaway in-memory MongoDB.
 * Uses Node's built-in test runner (node --test).
 */
const { describe, test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../src/app');
const Product = require('../src/models/Product');
const { getStockStatus } = require('../src/models/Product');

let mongo;
let app;

const validProduct = {
  name: 'Wireless Keyboard',
  sku: 'kb-001',
  category: 'Electronics',
  quantity: 20,
  price: 1299,
  minimumStock: 5,
};

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('stockwise-test'));
  await Product.syncIndexes();
  app = createApp();
});

afterEach(async () => {
  await Product.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

/** Checks that every key in `expected` equals the same key in `actual`. */
function assertMatches(actual, expected) {
  for (const [key, value] of Object.entries(expected)) {
    assert.deepEqual(actual[key], value, `mismatch on "${key}"`);
  }
}

const createProduct = (overrides = {}) =>
  request(app).post('/api/products').send({ ...validProduct, ...overrides });

describe('getStockStatus', () => {
  test('classifies stock levels', () => {
    assert.equal(getStockStatus(0, 5), 'Out of Stock');
    assert.equal(getStockStatus(5, 5), 'Low Stock');
    assert.equal(getStockStatus(3, 5), 'Low Stock');
    assert.equal(getStockStatus(6, 5), 'In Stock');
  });
});

describe('GET /api/health', () => {
  test('reports server and database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assertMatches(res.body, { success: true, status: 'ok', database: 'connected' });
  });
});

describe('POST /api/products', () => {
  test('creates a product and saves it in MongoDB', async () => {
    const res = await createProduct();
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assertMatches(res.body.data, {
      name: 'Wireless Keyboard',
      sku: 'KB-001', // uppercased by the schema
      status: 'In Stock',
    });
    const saved = await Product.findById(res.body.data.id);
    assert.notEqual(saved, null);
    assert.equal(saved.quantity, 20);
  });

  test('rejects missing required fields with field-level errors', async () => {
    const res = await request(app).post('/api/products').send({ name: 'Mouse' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    for (const field of ['sku', 'category', 'quantity', 'price']) {
      assert.ok(field in res.body.errors, `expected an error for ${field}`);
    }
  });

  test('rejects negative quantity and price', async () => {
    const res = await createProduct({ quantity: -1, price: -10 });
    assert.equal(res.status, 400);
    assert.ok('quantity' in res.body.errors);
    assert.ok('price' in res.body.errors);
  });

  test('rejects numbers sent as strings and decimal quantities', async () => {
    const res = await createProduct({ quantity: '10', minimumStock: 2.5 });
    assert.equal(res.status, 400);
    assert.ok('quantity' in res.body.errors);
    assert.match(res.body.errors.minimumStock, /whole number/);
  });

  test('rejects an invalid SKU format (schema validation)', async () => {
    const res = await createProduct({ sku: 'bad sku!' });
    assert.equal(res.status, 400);
    assert.ok('sku' in res.body.errors);
  });

  test('rejects a duplicate SKU with 409', async () => {
    await createProduct();
    const res = await createProduct({ name: 'Another keyboard', sku: 'KB-001' });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /sku already exists/i);
  });

  test('ignores fields the client may not set', async () => {
    const res = await createProduct({ status: 'In Stock', createdAt: '2000-01-01' });
    assert.equal(res.status, 201);
    assert.notEqual(new Date(res.body.data.createdAt).getFullYear(), 2000);
  });

  test('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    assert.equal(res.status, 400);
    assert.match(res.body.message, /malformed json/i);
  });
});

describe('GET /api/products', () => {
  beforeEach(async () => {
    await Product.insertMany([
      { ...validProduct, name: 'Keyboard', sku: 'A-1', quantity: 20 },
      { ...validProduct, name: 'Mouse', sku: 'A-2', quantity: 3 },
      { ...validProduct, name: 'Monitor', sku: 'A-3', quantity: 0 },
      { ...validProduct, name: 'Notebook', sku: 'B-1', category: 'Stationery', quantity: 50 },
    ]);
  });

  test('lists all products', async () => {
    const res = await request(app).get('/api/products');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 4);
  });

  test('searches by name or SKU, case-insensitive', async () => {
    const byName = await request(app).get('/api/products?search=mo');
    assert.deepEqual(byName.body.data.map((p) => p.name).sort(), ['Monitor', 'Mouse']);
    const bySku = await request(app).get('/api/products?search=b-1');
    assert.deepEqual(bySku.body.data.map((p) => p.name), ['Notebook']);
  });

  test('treats regex characters in search as plain text', async () => {
    const res = await request(app).get('/api/products?search=.*');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
  });

  test('filters by category', async () => {
    const res = await request(app).get('/api/products?category=Stationery');
    assert.deepEqual(res.body.data.map((p) => p.name), ['Notebook']);
  });

  test('filters by stock status', async () => {
    const low = await request(app).get('/api/products?status=low-stock');
    assert.deepEqual(low.body.data.map((p) => p.name), ['Mouse']);
    const out = await request(app).get('/api/products?status=out-of-stock');
    assert.deepEqual(out.body.data.map((p) => p.name), ['Monitor']);
    const inStock = await request(app).get('/api/products?status=in-stock&sort=name');
    assert.deepEqual(inStock.body.data.map((p) => p.name), ['Keyboard', 'Notebook']);
  });

  test('sorts by a field', async () => {
    const res = await request(app).get('/api/products?sort=-quantity');
    assert.deepEqual(res.body.data.map((p) => p.quantity), [50, 20, 3, 0]);
  });

  test('rejects an unknown status or sort field', async () => {
    assert.equal((await request(app).get('/api/products?status=lots')).status, 400);
    assert.equal((await request(app).get('/api/products?sort=password')).status, 400);
  });
});

describe('GET /api/products/stats and /categories', () => {
  test('returns zeros when the inventory is empty', async () => {
    const res = await request(app).get('/api/products/stats');
    assert.equal(res.status, 200);
    assertMatches(res.body.data, {
      totalProducts: 0,
      totalUnits: 0,
      inventoryValue: 0,
      lowStock: 0,
      outOfStock: 0,
    });
  });

  test('computes dashboard numbers', async () => {
    await Product.insertMany([
      { ...validProduct, sku: 'S-1', quantity: 10, price: 100, minimumStock: 5 },
      { ...validProduct, sku: 'S-2', quantity: 2, price: 50, minimumStock: 5 },
      { ...validProduct, sku: 'S-3', quantity: 0, price: 999, category: 'Pantry' },
    ]);
    const res = await request(app).get('/api/products/stats');
    assertMatches(res.body.data, {
      totalProducts: 3,
      totalUnits: 12,
      inventoryValue: 1100,
      lowStock: 1,
      outOfStock: 1,
    });
    assert.equal(res.body.data.needsRestock.length, 2);
    assert.equal(res.body.data.inStock, 1);

    // stockLevels: ranked by quantity / minimumStock, lowest coverage first.
    const levels = res.body.data.stockLevels;
    assert.deepEqual(
      levels.map((p) => [p.sku, p.status]),
      [
        ['S-3', 'Out of Stock'],
        ['S-2', 'Low Stock'],
        ['S-1', 'In Stock'],
      ]
    );
    assert.equal(typeof levels[0].id, 'string');
    assert.deepEqual(res.body.data.byCategory.map((c) => c.category), ['Electronics', 'Pantry']);

    const categories = await request(app).get('/api/products/categories');
    assert.deepEqual(categories.body.data, ['Electronics', 'Pantry']);
  });
});

describe('GET/PUT/DELETE /api/products/:id', () => {
  test('gets one product', async () => {
    const created = await createProduct();
    const res = await request(app).get(`/api/products/${created.body.data.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'Wireless Keyboard');
  });

  test('returns 400 for an invalid id and 404 for a missing one', async () => {
    assert.equal((await request(app).get('/api/products/not-an-id')).status, 400);
    const missingId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/products/${missingId}`);
    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'Product not found');
  });

  test('updates only the fields sent', async () => {
    const created = await createProduct();
    const res = await request(app)
      .put(`/api/products/${created.body.data.id}`)
      .send({ quantity: 3 });
    assert.equal(res.status, 200);
    assertMatches(res.body.data, { quantity: 3, name: 'Wireless Keyboard', status: 'Low Stock' });
  });

  test('validates updates', async () => {
    const created = await createProduct();
    const id = created.body.data.id;
    assert.equal((await request(app).put(`/api/products/${id}`).send({})).status, 400);
    assert.equal((await request(app).put(`/api/products/${id}`).send({ name: '' })).status, 400);
    assert.equal((await request(app).put(`/api/products/${id}`).send({ price: -5 })).status, 400);
  });

  test('refuses to update to a SKU another product uses', async () => {
    await createProduct({ sku: 'TAKEN-1' });
    const other = await createProduct({ sku: 'FREE-1' });
    const res = await request(app)
      .put(`/api/products/${other.body.data.id}`)
      .send({ sku: 'taken-1' });
    assert.equal(res.status, 409);
  });

  test('returns 404 when updating a missing product', async () => {
    const res = await request(app)
      .put(`/api/products/${new mongoose.Types.ObjectId()}`)
      .send({ quantity: 1 });
    assert.equal(res.status, 404);
  });

  test('deletes a product', async () => {
    const created = await createProduct();
    const id = created.body.data.id;
    const res = await request(app).delete(`/api/products/${id}`);
    assert.equal(res.status, 200);
    assert.equal(await Product.findById(id), null);
    assert.equal((await request(app).delete(`/api/products/${id}`)).status, 404);
  });
});

describe('PATCH /api/products/:id/stock', () => {
  test('adds and removes stock', async () => {
    const created = await createProduct({ quantity: 5 });
    const id = created.body.data.id;
    const added = await request(app).patch(`/api/products/${id}/stock`).send({ change: 10 });
    assert.equal(added.body.data.quantity, 15);
    const removed = await request(app).patch(`/api/products/${id}/stock`).send({ change: -15 });
    assertMatches(removed.body.data, { quantity: 0, status: 'Out of Stock' });
  });

  test('refuses to remove more than is in stock', async () => {
    const created = await createProduct({ quantity: 2 });
    const id = created.body.data.id;
    const res = await request(app).patch(`/api/products/${id}/stock`).send({ change: -3 });
    assert.equal(res.status, 400);
    assert.equal((await Product.findById(id)).quantity, 2);
  });

  test('validates the change value', async () => {
    const created = await createProduct();
    const id = created.body.data.id;
    for (const change of [0, 1.5, '3', undefined]) {
      const res = await request(app).patch(`/api/products/${id}/stock`).send({ change });
      assert.equal(res.status, 400);
    }
  });
});

describe('unknown routes', () => {
  test('return 404 JSON', async () => {
    const res = await request(app).get('/api/nothing-here');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
