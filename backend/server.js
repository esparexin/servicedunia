require('dotenv').config();
const app = require('./src/app');
const { connectDB, registerShutdownHandlers } = require('./src/config/db');
const { verifyProductionSecurityConfig } = require('./src/config/security');
const mediaLifecycle = require('./src/services/mediaLifecycle.service');

const PORT = Number(process.env.PORT) || 5000;
const ORPHAN_SWEEP_MS = 60 * 60 * 1000;

async function startServer() {
  try {
    verifyProductionSecurityConfig();
    await connectDB();
    console.log('✅ MongoDB Connected');
    const sweepTimer = setInterval(() => {
      void mediaLifecycle.cleanupAbandonedPendingMedia().catch(() => {});
    }, ORPHAN_SWEEP_MS);
    sweepTimer.unref();
    const server = app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
    registerShutdownHandlers(server);
  } catch (err) {
    console.error('❌ Database connection error:', err.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err && err.message ? err.message : err}`);
  process.exit(1);
});

startServer();
