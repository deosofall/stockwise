const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB.
 *
 * - If MONGO_URI is set (e.g. a MongoDB Atlas connection string), it is used.
 * - If it is not set and we are not in production, an in-memory MongoDB is
 *   started so the app can be tried without any setup. Data is lost when the
 *   server stops, so use Atlas for real use.
 */
async function connectDB() {
  let uri = process.env.MONGO_URI;

  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGO_URI is not set. Add it to server/.env');
    }
    // Loaded lazily: it is a dev dependency and only needed in this case.
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('stockwise');
    console.warn(
      '[db] MONGO_URI not set: using a temporary in-memory MongoDB. ' +
        'Data will be lost when the server stops.'
    );
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
  return { inMemory: Boolean(memoryServer) };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
