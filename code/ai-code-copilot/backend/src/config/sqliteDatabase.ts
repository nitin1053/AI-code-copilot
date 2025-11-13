import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { logger } from './logger';

interface SQLiteConfig {
  filePath: string;
  verbose?: boolean;
  readonly?: boolean;
  fileMustExist?: boolean;
  timeout?: number;
}

class SQLiteDatabaseManager {
  private db: Database.Database | null = null;
  private config: SQLiteConfig;

  constructor() {
    // Create database directory if it doesn't exist
    const dbDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    this.config = {
      filePath: path.join(dbDir, 'ai_code_copilot.db'),
      verbose: process.env.NODE_ENV === 'development',
      readonly: false,
      fileMustExist: false,
      timeout: 10000
    };
  }

  async connect(): Promise<void> {
    try {
      if (this.db) {
        logger.info('SQLite database already connected');
        return;
      }

      // Import better-sqlite3 dynamically to handle potential issues
      const BetterSqlite3 = (await import('better-sqlite3')).default;
      
      this.db = new BetterSqlite3(this.config.filePath, {
        verbose: this.config.verbose ? console.log : undefined,
        readonly: this.config.readonly,
        fileMustExist: this.config.fileMustExist,
        timeout: this.config.timeout
      });

      // Test the connection
      this.db.exec('SELECT 1');

      logger.info('🗄️ SQLite database connected successfully', {
        filePath: this.config.filePath
      });

      // Initialize database schema
      await this.initializeSchema();

    } catch (error) {
      logger.error('❌ Failed to connect to SQLite database', { 
        error: error instanceof Error ? error.message : 'Unknown error',
        filePath: this.config.filePath
      });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      logger.info('🗄️ SQLite database disconnected');
    }
  }

  getDb(): Database.Database {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  query<T = any>(sql: string, params: any[] = []): T[] {
    const db = this.getDb();
    try {
      const stmt = db.prepare(sql);
      return stmt.all(params) as T[];
    } catch (error) {
      logger.error('Database query failed', { 
        sql: sql.substring(0, 100) + '...', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  queryOne<T = any>(sql: string, params: any[] = []): T | null {
    const db = this.getDb();
    try {
      const stmt = db.prepare(sql);
      return (stmt.get(params) as T) || null;
    } catch (error) {
      logger.error('Database query failed', { 
        sql: sql.substring(0, 100) + '...', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  run(sql: string, params: any[] = []): Database.RunResult {
    const db = this.getDb();
    try {
      const stmt = db.prepare(sql);
      return stmt.run(params);
    } catch (error) {
      logger.error('Database command failed', { 
        sql: sql.substring(0, 100) + '...', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  transaction<T>(callback: (db: Database.Database) => T): T {
    const db = this.getDb();
    const transaction = db.transaction(callback);
    return transaction(db);
  }

  private async initializeSchema(): Promise<void> {
    try {
      const db = this.getDb();

      // Create scan_sessions table
      db.exec(`
        CREATE TABLE IF NOT EXISTS scan_sessions (
          id TEXT PRIMARY KEY,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          file_count INTEGER DEFAULT 0,
          total_issues INTEGER DEFAULT 0,
          status TEXT CHECK(status IN ('scanning', 'completed', 'failed')) DEFAULT 'scanning',
          metadata TEXT
        )
      `);

      // Create scanned_files table
      db.exec(`
        CREATE TABLE IF NOT EXISTS scanned_files (
          id TEXT PRIMARY KEY,
          session_id TEXT,
          file_path TEXT NOT NULL,
          file_type TEXT,
          file_size INTEGER,
          content_hash TEXT,
          scan_date DATETIME DEFAULT CURRENT_TIMESTAMP,
          issue_count INTEGER DEFAULT 0,
          status TEXT CHECK(status IN ('pending', 'scanned', 'error')) DEFAULT 'pending',
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE
        )
      `);

      // Create issues table
      db.exec(`
        CREATE TABLE IF NOT EXISTS issues (
          id TEXT PRIMARY KEY,
          file_id TEXT,
          session_id TEXT,
          rule TEXT NOT NULL,
          severity TEXT CHECK(severity IN ('error', 'warning', 'info')) DEFAULT 'warning',
          category TEXT,
          message TEXT,
          element TEXT,
          line_number INTEGER,
          column_number INTEGER,
          context_before TEXT,
          context_after TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (file_id) REFERENCES scanned_files(id) ON DELETE CASCADE,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE
        )
      `);

      // Create fixes table
      db.exec(`
        CREATE TABLE IF NOT EXISTS fixes (
          id TEXT PRIMARY KEY,
          issue_id TEXT,
          session_id TEXT,
          original_code TEXT,
          fixed_code TEXT,
          explanation TEXT,
          ai_confidence REAL,
          is_applied BOOLEAN DEFAULT FALSE,
          applied_at DATETIME NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE
        )
      `);

      // Create project_statistics table
      db.exec(`
        CREATE TABLE IF NOT EXISTS project_statistics (
          id TEXT PRIMARY KEY,
          session_id TEXT,
          total_files INTEGER DEFAULT 0,
          total_issues INTEGER DEFAULT 0,
          total_fixes INTEGER DEFAULT 0,
          fixes_applied INTEGER DEFAULT 0,
          accessibility_issues INTEGER DEFAULT 0,
          seo_issues INTEGER DEFAULT 0,
          performance_issues INTEGER DEFAULT 0,
          security_issues INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE
        )
      `);

      // Create indexes
      db.exec(`CREATE INDEX IF NOT EXISTS idx_scanned_files_session_id ON scanned_files(session_id)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_issues_file_id ON issues(file_id)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_issues_session_id ON issues(session_id)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_issues_rule ON issues(rule)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_fixes_issue_id ON fixes(issue_id)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_fixes_session_id ON fixes(session_id)`);

      logger.info('📊 SQLite database schema initialized successfully');

    } catch (error) {
      logger.error('Failed to initialize SQLite database schema', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      this.queryOne('SELECT 1');
      return true;
    } catch (error) {
      logger.error('SQLite database health check failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return false;
    }
  }
}

// Create and export a singleton instance
export const sqliteDatabase = new SQLiteDatabaseManager();
export default sqliteDatabase;