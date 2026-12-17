/**
 * Replaces all products in the database at MONGO_URI with the sample data.
 * Usage: npm run seed   (from the server folder)
 */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Product = require('../src/models/Product');
const sampleProducts = require('./sampleProducts');

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany({});
    await Product.syncIndexes();
    await Product.insertMany(sampleProducts);
    console.log(`Seeded ${sampleProducts.length} products into "${mongoose.connection.name}".`);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
