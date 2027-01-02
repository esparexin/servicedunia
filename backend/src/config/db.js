const mongoose = require('mongoose');

let activeConnectPromise = null;

function getDbConfig() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri || !/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    throw new Error('MONGODB_URI must be configured with a valid mongodb:// or mongodb+srv:// scheme');
  }

  const dbName = (process.env.MONGODB_DB_NAME || 'servicedunia').trim();
  const parsedPool = Number(process.env.MONGODB_MAX_POOL_SIZE || 10);
  const maxPoolSize = Number.isFinite(parsedPool) && parsedPool >= 1 ? Math.floor(parsedPool) : 10;

  return { uri, dbName, maxPoolSize };
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (activeConnectPromise) {
    return activeConnectPromise;
  }

  const { uri, dbName, maxPoolSize } = getDbConfig();

  activeConnectPromise = mongoose
    .connect(uri, {
      dbName,
      maxPoolSize,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      ignoreUndefined: true,
      autoIndex: process.env.NODE_ENV !== 'production',
    })
    .then((conn) => conn.connection)
    .finally(() => {
      activeConnectPromise = null;
    });

  return activeConnectPromise;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDbReadiness() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    ready: readyState === 1,
    state: stateMap[readyState] || 'disconnected',
  };
}

function registerShutdownHandlers(server) {
  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; closing HTTP server and database connection...`);
    try {
      if (server && typeof server.close === 'function') {
        await new Promise((resolve) => server.close(resolve));
      }
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Graceful shutdown error:', err.message);
      process.exit(1);
    }
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

async function runInTransaction(work) {
  if (mongoose.connection.readyState !== 1) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Database connection is required for transactional execution');
    }
    return work(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

const withSession = (query, session) => (session && typeof query?.session === 'function' ? query.session(session) : query);

const createInSession = async (Model, doc, session) =>
  session ? (await Model.create([doc], { session }))[0] : await Model.create(doc);

module.exports = {
  getDbConfig,
  connectDB,
  disconnectDB,
  getDbReadiness,
  registerShutdownHandlers,
  runInTransaction,
  withSession,
  createInSession,
};
