import * as fs from 'fs-extra';
import * as path from 'path';
import { CacheEntry } from '../utils/types';

export class CacheStore {
  private cacheDir: string;
  private defaultTTL: number;

  constructor(cacheDir = 'cache', defaultTTL = 3600) {
    this.cacheDir = cacheDir;
    this.defaultTTL = defaultTTL; // seconds
    this.ensureCacheDirectory();
  }

  private async ensureCacheDirectory(): Promise<void> {
    await fs.ensureDir(this.cacheDir);
  }

  private getCacheFilePath(key: string): string {
    const safeKey = key.replace(/[^a-zA-Z0-9]/g, '_');
    return path.join(this.cacheDir, `${safeKey}.json`);
  }

  private isExpired(entry: CacheEntry): boolean {
    const now = Date.now();
    return now > (entry.timestamp + (entry.ttl * 1000));
  }

  async set<T>(key: string, data: T, ttl?: number): Promise<void> {
    const entry: CacheEntry<T> = {
      key,
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL
    };

    const filePath = this.getCacheFilePath(key);
    
    try {
      await fs.writeFile(filePath, JSON.stringify(entry, null, 2));
    } catch (error) {
      console.error(`Failed to write cache entry for key ${key}:`, error);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const filePath = this.getCacheFilePath(key);
    
    try {
      if (!(await fs.pathExists(filePath))) {
        return null;
      }

      const content = await fs.readFile(filePath, 'utf-8');
      const entry: CacheEntry<T> = JSON.parse(content);

      if (this.isExpired(entry)) {
        await this.delete(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      console.error(`Failed to read cache entry for key ${key}:`, error);
      return null;
    }
  }

  async has(key: string): Promise<boolean> {
    const data = await this.get(key);
    return data !== null;
  }

  async delete(key: string): Promise<void> {
    const filePath = this.getCacheFilePath(key);
    
    try {
      await fs.remove(filePath);
    } catch (error) {
      console.error(`Failed to delete cache entry for key ${key}:`, error);
    }
  }

  async clear(): Promise<void> {
    try {
      await fs.emptyDir(this.cacheDir);
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  async cleanup(): Promise<void> {
    try {
      const files = await fs.readdir(this.cacheDir);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(this.cacheDir, file);
          
          try {
            const content = await fs.readFile(filePath, 'utf-8');
            const entry: CacheEntry = JSON.parse(content);
            
            if (this.isExpired(entry)) {
              await fs.remove(filePath);
            }
          } catch (error) {
            // Remove corrupted cache files
            await fs.remove(filePath);
          }
        }
      }
    } catch (error) {
      console.error('Failed to cleanup cache:', error);
    }
  }

  async getStats(): Promise<{
    totalEntries: number;
    totalSize: number;
    expiredEntries: number;
  }> {
    const stats = {
      totalEntries: 0,
      totalSize: 0,
      expiredEntries: 0
    };

    try {
      const files = await fs.readdir(this.cacheDir);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(this.cacheDir, file);
          const fileStats = await fs.stat(filePath);
          
          stats.totalEntries++;
          stats.totalSize += fileStats.size;
          
          try {
            const content = await fs.readFile(filePath, 'utf-8');
            const entry: CacheEntry = JSON.parse(content);
            
            if (this.isExpired(entry)) {
              stats.expiredEntries++;
            }
          } catch (error) {
            stats.expiredEntries++;
          }
        }
      }
    } catch (error) {
      console.error('Failed to get cache stats:', error);
    }

    return stats;
  }

  // Generate cache key from scan options or file content
  generateScanCacheKey(targetPath: string, options: any): string {
    const keyParts = [
      'scan',
      targetPath,
      JSON.stringify(options)
    ];
    
    return Buffer.from(keyParts.join('|')).toString('base64');
  }

  generateFileCacheKey(filePath: string, content: string): string {
    const hash = this.simpleHash(content);
    return `file_${filePath.replace(/[^a-zA-Z0-9]/g, '_')}_${hash}`;
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

// Create singleton instance
export const cacheStore = new CacheStore(
  process.env.CACHE_DIR || 'cache',
  parseInt(process.env.CACHE_TTL || '3600', 10)
);