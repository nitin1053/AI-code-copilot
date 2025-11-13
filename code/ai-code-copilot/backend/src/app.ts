import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { logger } from './config/logger';
import database from './config/database';
import sqliteDatabase from './config/sqliteDatabase';

// Import routes
import scanRoutes from './api/routes/scan.route';
import fixRoutes from './api/routes/fix.route';
import tokensRoutes from './api/routes/tokens.route';

// Load environment variables
dotenv.config();

const app = express();

// Initialize database connection
export const initializeDatabase = async (): Promise<void> => {
  try {
    const dbType = process.env.DATABASE_TYPE || 'sqlite';
    
    if (dbType === 'mysql') {
      await database.connect();
      logger.info('MySQL database initialization completed');
    } else {
      await sqliteDatabase.connect();
      logger.info('SQLite database initialization completed');
    }
  } catch (error) {
    logger.error('Database initialization failed', { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
    // Continue without database for now
  }
};

// Middleware
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001', 
    'http://localhost:3002',
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter((url): url is string => Boolean(url)),
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/scan', scanRoutes);
app.use('/api/fix', fixRoutes);
app.use('/api/tokens', tokensRoutes);

// Basic health check endpoint
app.get('/api/health', async (_req, res) => {
  const dbType = process.env.DATABASE_TYPE || 'sqlite';
  const dbHealthy = dbType === 'mysql' 
    ? await database.healthCheck() 
    : await sqliteDatabase.healthCheck();
  
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services: {
      groq: !!process.env.GROQ_API_KEY,
      openai: !!process.env.OPENAI_API_KEY,
      database: dbHealthy,
      databaseType: dbType,
      cache: true,
      logging: true
    }
  });
});

// Main status endpoint
app.get('/api/status', (_req, res) => {
  res.json({
    message: 'AI Code Copilot API is running',
    version: '1.0.0',
    features: [
      'Code scanning (HTML, JSX, TSX, CSS)',
      'AI-powered fix suggestions',
      'Design token validation',
      'Performance optimization',
      'Accessibility checking (WCAG 2.2 AA)',
      'Security analysis',
      'SEO optimization',
      'Internationalization support'
    ],
    endpoints: {
      scan: '/api/scan',
      fix: '/api/fix',
      tokens: '/api/tokens',
      health: '/api/health'
    },
    limits: {
      maxFiles: 200,
      maxFileSize: '10MB',
      cacheEnabled: true,
      aiEnabled: !!process.env.GROQ_API_KEY
    }
  });
});

// Error handling middleware
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error:', { error: err.message, stack: err.stack });
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req: express.Request, res: express.Response) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.originalUrl} not found`
  });
});

export { app };