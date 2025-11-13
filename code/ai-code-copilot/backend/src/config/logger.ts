import * as fs from 'fs-extra';
import * as path from 'path';
import { LogEntry } from '../utils/types';

export class Logger {
  private logFile: string;
  private logLevel: 'debug' | 'info' | 'warn' | 'error';
  private logLevels = { debug: 0, info: 1, warn: 2, error: 3 };

  constructor(logFile = 'logs/app.log', logLevel: 'debug' | 'info' | 'warn' | 'error' = 'info') {
    this.logFile = logFile;
    this.logLevel = logLevel;
    this.ensureLogDirectory();
  }

  private async ensureLogDirectory(): Promise<void> {
    const logDir = path.dirname(this.logFile);
    await fs.ensureDir(logDir);
  }

  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    return this.logLevels[level] >= this.logLevels[this.logLevel];
  }

  private formatLogEntry(entry: LogEntry): string {
    const contextStr = entry.context ? ` | ${JSON.stringify(entry.context)}` : '';
    return `[${entry.timestamp}] ${entry.level.toUpperCase()}: ${entry.message}${contextStr}`;
  }

  private async writeLog(entry: LogEntry): Promise<void> {
    if (!this.shouldLog(entry.level)) return;

    const formattedEntry = this.formatLogEntry(entry);
    
    // Console output
    switch (entry.level) {
      case 'error':
        console.error(formattedEntry);
        break;
      case 'warn':
        console.warn(formattedEntry);
        break;
      case 'info':
        console.info(formattedEntry);
        break;
      case 'debug':
        console.debug(formattedEntry);
        break;
    }

    // File output
    try {
      await fs.appendFile(this.logFile, formattedEntry + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  async debug(message: string, context?: Record<string, any>): Promise<void> {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'debug',
      message
    };
    if (context) entry.context = context;
    await this.writeLog(entry);
  }

  async info(message: string, context?: Record<string, any>): Promise<void> {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      message
    };
    if (context) entry.context = context;
    await this.writeLog(entry);
  }

  async warn(message: string, context?: Record<string, any>): Promise<void> {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      message
    };
    if (context) entry.context = context;
    await this.writeLog(entry);
  }

  async error(message: string, context?: Record<string, any>): Promise<void> {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'error',
      message
    };
    if (context) entry.context = context;
    await this.writeLog(entry);
  }

  async clearLogs(): Promise<void> {
    try {
      await fs.remove(this.logFile);
      await this.ensureLogDirectory();
    } catch (error) {
      console.error('Failed to clear logs:', error);
    }
  }

  async rotateLogs(maxSizeMB = 50): Promise<void> {
    try {
      const stats = await fs.stat(this.logFile);
      const sizeMB = stats.size / (1024 * 1024);

      if (sizeMB > maxSizeMB) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const archiveFile = this.logFile.replace('.log', `-${timestamp}.log`);
        
        await fs.move(this.logFile, archiveFile);
        await this.ensureLogDirectory();
        
        await this.info('Log rotated', { archiveFile, sizeMB });
      }
    } catch (error) {
      console.error('Failed to rotate logs:', error);
    }
  }
}

// Create singleton instance
export const logger = new Logger(
  process.env.LOG_FILE || 'logs/app.log',
  (process.env.LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'info'
);