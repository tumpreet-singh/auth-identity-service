require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/auth';

async function start() {
  try {
    await connectDB(MONGO_URI);

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    const graceful = () => {
      console.info('Shutting down...');
      server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGINT', graceful);
    process.on('SIGTERM', graceful);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
