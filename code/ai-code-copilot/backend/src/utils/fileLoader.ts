import * as fs from 'fs-extra';
import * as path from 'path';
import { glob } from 'glob';
import { FileType, ScanOptions } from './types';

export class FileLoader {
  private readonly maxFileSize: number;
  private readonly maxFiles: number;

  constructor(maxFileSize = 10 * 1024 * 1024, maxFiles = 200) {
    this.maxFileSize = maxFileSize;
    this.maxFiles = maxFiles;
  }

  async loadFiles(options: ScanOptions): Promise<Array<{ path: string; content: string; type: FileType }>> {
    const { targetPath, includePatterns = [], excludePatterns = [] } = options;

    // Default patterns for web files
    const defaultIncludes = [
      '**/*.html',
      '**/*.jsx',
      '**/*.tsx', 
      '**/*.css',
      '**/*.js',
      '**/*.ts'
    ];

    const patterns = includePatterns.length > 0 ? includePatterns : defaultIncludes;
    const files: string[] = [];

    // Find all matching files
    for (const pattern of patterns) {
      const matches = await glob(pattern, {
        cwd: targetPath,
        absolute: true,
        ignore: [
          'node_modules/**',
          'dist/**',
          'build/**',
          '.git/**',
          '**/*.min.*',
          ...excludePatterns
        ]
      });
      files.push(...matches);
    }

    // Remove duplicates and limit file count
    const uniqueFiles = [...new Set(files)].slice(0, this.maxFiles);
    const results: Array<{ path: string; content: string; type: FileType }> = [];

    for (const filePath of uniqueFiles) {
      try {
        const stats = await fs.stat(filePath);
        
        // Skip files that are too large
        if (stats.size > this.maxFileSize) {
          console.warn(`Skipping large file: ${filePath} (${stats.size} bytes)`);
          continue;
        }

        const content = await fs.readFile(filePath, 'utf-8');
        const type = this.getFileType(filePath);
        
        results.push({
          path: path.relative(targetPath, filePath),
          content,
          type
        });

      } catch (error) {
        console.error(`Error reading file ${filePath}:`, error);
      }
    }

    return results;
  }

  private getFileType(filePath: string): FileType {
    const ext = path.extname(filePath).toLowerCase();
    
    switch (ext) {
      case '.html':
      case '.htm':
        return 'html';
      case '.jsx':
        return 'jsx';
      case '.tsx':
        return 'tsx';
      case '.css':
        return 'css';
      default:
        return 'unknown';
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async createDirectoryIfNotExists(dirPath: string): Promise<void> {
    await fs.ensureDir(dirPath);
  }

  async getFileStats(filePath: string) {
    const stats = await fs.stat(filePath);
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n').length;
    
    return {
      size: stats.size,
      lines,
      lastModified: stats.mtime,
      type: this.getFileType(filePath)
    };
  }

  isWebFile(filePath: string): boolean {
    const webExtensions = ['.html', '.htm', '.jsx', '.tsx', '.css', '.js', '.ts'];
    const ext = path.extname(filePath).toLowerCase();
    return webExtensions.includes(ext);
  }

  async validatePath(targetPath: string): Promise<{ valid: boolean; error?: string }> {
    try {
      const stats = await fs.stat(targetPath);
      
      if (!stats.isDirectory()) {
        return { valid: false, error: 'Target path must be a directory' };
      }

      // Check if directory is readable
      await fs.access(targetPath, fs.constants.R_OK);
      
      return { valid: true };
    } catch (error) {
      return { 
        valid: false, 
        error: error instanceof Error ? error.message : 'Unknown error accessing path'
      };
    }
  }
}