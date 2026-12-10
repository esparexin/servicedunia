require('dotenv').config();
const app = require('./src/app');
const { connectDB, registerShutdownHandlers } = require('./src/config/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('✅ MongoDB Connected');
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
