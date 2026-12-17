require('dotenv').config({ quiet: true });

const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const Product = require('./models/Product');
const sampleProducts = require('../scripts/sampleProducts');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    const { inMemory } = await connectDB();

    // The in-memory database starts empty, so fill it with sample data.
    if (inMemory && (await Product.estimatedDocumentCount()) === 0) {
      await Product.insertMany(sampleProducts);
      console.log(`[db] Loaded ${sampleProducts.length} sample products`);
    }

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[server] StockWise API running on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`[server] ${signal} received, shutting down`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[server] Failed to start:', error.message);
    process.exit(1);
  }
}

start();
