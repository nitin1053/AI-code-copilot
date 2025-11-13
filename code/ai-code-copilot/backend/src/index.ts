import dotenv from 'dotenv';

// Load environment variables first
dotenv.config();

import { app, initializeDatabase } from './app';
import { logger } from './config/logger';
import database from './config/database';
import sqliteDatabase from './config/sqliteDatabase';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Initialize database
    await initializeDatabase();

    // Start the server
    app.listen(PORT, () => {
      logger.info(`🚀 AI Code Copilot API server started on port ${PORT}`);
      logger.info(`📚 API Documentation: http://localhost:${PORT}/api/status`);
      logger.info(`🔍 Health Check: http://localhost:${PORT}/api/health`);
      
      if (process.env.NODE_ENV === 'development') {
        logger.info('🔧 Development mode enabled');
      }
    });

    // Graceful shutdown handling
    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM signal, shutting down gracefully');
      const dbType = process.env.DATABASE_TYPE || 'sqlite';
      if (dbType === 'mysql') {
        await database.disconnect();
      } else {
        await sqliteDatabase.disconnect();
      }
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('Received SIGINT signal, shutting down gracefully');
      const dbType = process.env.DATABASE_TYPE || 'sqlite';
      if (dbType === 'mysql') {
        await database.disconnect();
      } else {
        await sqliteDatabase.disconnect();
      }
      process.exit(0);
    });

  } catch (error) {
    logger.error('Failed to start server:', { error });
    process.exit(1);
  }
}

// Start the server
startServer().catch((error) => {
  logger.error('Unhandled error during server startup:', { error });
  process.exit(1);
});