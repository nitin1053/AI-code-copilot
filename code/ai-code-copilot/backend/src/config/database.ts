import mysql from 'mysql2/promise';
import { logger } from './logger';

interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  connectionLimit: number;
  acquireTimeout: number;
  timeout: number;
  reconnect: boolean;
  charset: string;
}

class DatabaseManager {
  private pool: mysql.Pool | null = null;
  private config: DatabaseConfig;

  constructor() {
    this.config = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      database: process.env.DB_NAME || 'ai_code_copilot',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10'),
      acquireTimeout: parseInt(process.env.DB_TIMEOUT || '60000'),
      timeout: parseInt(process.env.DB_TIMEOUT || '60000'),
      reconnect: true,
      charset: 'utf8mb4'
    };
  }

  async connect(): Promise<void> {
    try {
      if (this.pool) {
        logger.info('Database pool already exists');
        return;
      }

      this.pool = mysql.createPool(this.config);

      // Test the connection
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();

      logger.info('🗄️ MySQL database connected successfully', {
        host: this.config.host,
        port: this.config.port,
        database: this.config.database
      });

      // Initialize database schema
      await this.initializeSchema();

    } catch (error) {
      logger.error('❌ Failed to connect to MySQL database', { 
        error: error instanceof Error ? error.message : 'Unknown error',
        config: {
          host: this.config.host,
          port: this.config.port,
          database: this.config.database,
          user: this.config.user
        }
      });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      logger.info('🗄️ MySQL database disconnected');
    }
  }

  getPool(): mysql.Pool {
    if (!this.pool) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.pool;
  }

  async query<T = any>(sql: string, params?: any[]): Promise<T[]> {
    const pool = this.getPool();
    try {
      const [rows] = await pool.execute(sql, params);
      return rows as T[];
    } catch (error) {
      logger.error('Database query failed', { 
        sql: sql.substring(0, 100) + '...', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  async queryOne<T = any>(sql: string, params?: any[]): Promise<T | null> {
    const results = await this.query<T>(sql, params);
    return results.length > 0 ? (results[0] ?? null) : null;
  }

  async transaction<T>(callback: (connection: mysql.PoolConnection) => Promise<T>): Promise<T> {
    const pool = this.getPool();
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  private async initializeSchema(): Promise<void> {
    try {
      // Create database if it doesn't exist
      await this.query(`CREATE DATABASE IF NOT EXISTS \`${this.config.database}\``);
      await this.query(`USE \`${this.config.database}\``);

      // Create scan_sessions table
      await this.query(`
        CREATE TABLE IF NOT EXISTS scan_sessions (
          id VARCHAR(36) PRIMARY KEY,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          file_count INT DEFAULT 0,
          total_issues INT DEFAULT 0,
          status ENUM('scanning', 'completed', 'failed') DEFAULT 'scanning',
          metadata JSON
        )
      `);

      // Create scanned_files table
      await this.query(`
        CREATE TABLE IF NOT EXISTS scanned_files (
          id VARCHAR(36) PRIMARY KEY,
          session_id VARCHAR(36),
          file_path VARCHAR(1000) NOT NULL,
          file_type VARCHAR(50),
          file_size BIGINT,
          content_hash VARCHAR(64),
          scan_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          issue_count INT DEFAULT 0,
          status ENUM('pending', 'scanned', 'error') DEFAULT 'pending',
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE,
          INDEX idx_session_id (session_id),
          INDEX idx_file_path (file_path(255))
        )
      `);

      // Create issues table
      await this.query(`
        CREATE TABLE IF NOT EXISTS issues (
          id VARCHAR(36) PRIMARY KEY,
          file_id VARCHAR(36),
          session_id VARCHAR(36),
          rule VARCHAR(100) NOT NULL,
          severity ENUM('error', 'warning', 'info') DEFAULT 'warning',
          category VARCHAR(50),
          message TEXT,
          element TEXT,
          line_number INT,
          column_number INT,
          context_before TEXT,
          context_after TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (file_id) REFERENCES scanned_files(id) ON DELETE CASCADE,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE,
          INDEX idx_file_id (file_id),
          INDEX idx_session_id (session_id),
          INDEX idx_rule (rule),
          INDEX idx_severity (severity)
        )
      `);

      // Create fixes table
      await this.query(`
        CREATE TABLE IF NOT EXISTS fixes (
          id VARCHAR(36) PRIMARY KEY,
          issue_id VARCHAR(36),
          session_id VARCHAR(36),
          original_code TEXT,
          fixed_code TEXT,
          explanation TEXT,
          ai_confidence FLOAT,
          is_applied BOOLEAN DEFAULT FALSE,
          applied_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE,
          INDEX idx_issue_id (issue_id),
          INDEX idx_session_id (session_id),
          INDEX idx_applied (is_applied)
        )
      `);

      // Create project_statistics table
      await this.query(`
        CREATE TABLE IF NOT EXISTS project_statistics (
          id VARCHAR(36) PRIMARY KEY,
          session_id VARCHAR(36),
          total_files INT DEFAULT 0,
          total_issues INT DEFAULT 0,
          total_fixes INT DEFAULT 0,
          fixes_applied INT DEFAULT 0,
          accessibility_issues INT DEFAULT 0,
          seo_issues INT DEFAULT 0,
          performance_issues INT DEFAULT 0,
          security_issues INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE,
          INDEX idx_session_id (session_id)
        )
      `);

      logger.info('📊 Database schema initialized successfully');

    } catch (error) {
      logger.error('Failed to initialize database schema', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.query('SELECT 1');
      return true;
    } catch (error) {
      logger.error('Database health check failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return false;
    }
  }
}

// Create and export a singleton instance
export const database = new DatabaseManager();
export default database;