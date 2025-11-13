import { glob } from 'glob';
import * as fs from 'fs-extra';
import * as path from 'path';

export class FileProcessor {
  async discoverFiles(patterns: string[], options: any): Promise<string[]> {
    const files: string[] = [];
    
    for (const pattern of patterns) {
      try {
        const matches = await glob(pattern, {
          ignore: options.exclude || [],
          dot: false,
          absolute: true
        });
        files.push(...matches);
      } catch (error) {
        console.warn(`Warning: Could not process pattern "${pattern}"`);
      }
    }
    
    // Filter by include patterns
    const includePatterns = options.include || ['**/*.{html,htm,jsx,tsx,css}'];
    const filteredFiles = files.filter(file => {
      return includePatterns.some((pattern: string) => {
        return file.includes(pattern.replace('**/*', '').replace('*.', '.'));
      });
    });
    
    return [...new Set(filteredFiles)]; // Remove duplicates
  }

  async readFiles(filePaths: string[]): Promise<any[]> {
    const filesWithContent = [];
    
    for (const filePath of filePaths) {
      try {
        const stats = await fs.stat(filePath);
        const content = await fs.readFile(filePath, 'utf-8');
        
        filesWithContent.push({
          path: filePath,
          content,
          size: stats.size,
          type: this.getFileType(filePath),
          lastModified: stats.mtime
        });
      } catch (error) {
        console.warn(`Warning: Could not read file "${filePath}"`);
      }
    }
    
    return filesWithContent;
  }

  private getFileType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    switch (ext) {
      case '.jsx':
        return 'jsx';
      case '.tsx':
        return 'tsx';
      case '.css':
        return 'css';
      case '.html':
      case '.htm':
      default:
        return 'html';
    }
  }
}