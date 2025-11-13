import * as fs from 'fs-extra';
import * as path from 'path';
import { SuggestedFix, FixResult } from './types';

export class FileWriter {
  private backupDir: string;

  constructor(backupDir = '.ai-copilot-backup') {
    this.backupDir = backupDir;
  }

  async applyFixes(
    targetPath: string, 
    fixes: SuggestedFix[], 
    createBackup = true
  ): Promise<FixResult> {
    const result: FixResult = {
      applied: [],
      failed: [],
      filesModified: [],
      summary: {
        totalFixes: fixes.length,
        successfulFixes: 0,
        failedFixes: 0
      }
    };

    // Group fixes by file
    const fixesByFile = this.groupFixesByFile(fixes);

    for (const [filePath, fileFixes] of Object.entries(fixesByFile)) {
      try {
        const fullPath = path.join(targetPath, filePath);

        if (createBackup) {
          await this.createBackup(fullPath);
        }

        let content = await fs.readFile(fullPath, 'utf-8');
        let modified = false;

        // Apply fixes in reverse order (from end to start) to maintain line numbers
        const sortedFixes = fileFixes.sort((a, b) => {
          const aLine = this.extractLineNumber(a.target);
          const bLine = this.extractLineNumber(b.target);
          return bLine - aLine;
        });

        for (const fix of sortedFixes) {
          try {
            const newContent = await this.applyFixToContent(content, fix);
            if (newContent !== content) {
              content = newContent;
              modified = true;
              result.applied.push(fix);
              result.summary.successfulFixes++;
            }
          } catch (error) {
            result.failed.push({
              fix,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
            result.summary.failedFixes++;
          }
        }

        if (modified) {
          await fs.writeFile(fullPath, content, 'utf-8');
          result.filesModified.push(filePath);
        }

      } catch (error) {
        // Mark all fixes for this file as failed
        for (const fix of fileFixes) {
          result.failed.push({
            fix,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
          result.summary.failedFixes++;
        }
      }
    }

    return result;
  }

  private groupFixesByFile(fixes: SuggestedFix[]): Record<string, SuggestedFix[]> {
    const groups: Record<string, SuggestedFix[]> = {};

    for (const fix of fixes) {
      const filePath = this.extractFilePath(fix.target);
      if (!groups[filePath]) {
        groups[filePath] = [];
      }
      groups[filePath].push(fix);
    }

    return groups;
  }

  private async applyFixToContent(content: string, fix: SuggestedFix): Promise<string> {
    switch (fix.type) {
      case 'replace':
        return this.applyReplaceFix(content, fix);
      
      case 'insert':
        return this.applyInsertFix(content, fix);
      
      case 'delete':
        return this.applyDeleteFix(content, fix);
      
      case 'attribute':
        return this.applyAttributeFix(content, fix);
      
      case 'content':
        return this.applyContentFix(content, fix);
      
      default:
        throw new Error(`Unknown fix type: ${fix.type}`);
    }
  }

  private applyReplaceFix(content: string, fix: SuggestedFix): string {
    if (!fix.original) {
      throw new Error('Original content required for replace fix');
    }

    const replaced = content.replace(fix.original, fix.replacement);
    
    if (replaced === content) {
      throw new Error('Original content not found for replacement');
    }

    return replaced;
  }

  private applyInsertFix(content: string, fix: SuggestedFix): string {
    const lines = content.split('\n');
    const lineNumber = this.extractLineNumber(fix.target);
    
    if (lineNumber < 0 || lineNumber > lines.length) {
      throw new Error(`Invalid line number: ${lineNumber}`);
    }

    lines.splice(lineNumber, 0, fix.replacement);
    return lines.join('\n');
  }

  private applyDeleteFix(content: string, fix: SuggestedFix): string {
    if (!fix.original) {
      throw new Error('Original content required for delete fix');
    }

    return content.replace(fix.original, '');
  }

  private applyAttributeFix(content: string, fix: SuggestedFix): string {
    // Extract element selector and attribute from target
    const [selector, attribute] = fix.target.split('@');
    
    // Use regex to find and replace attribute
    const regex = new RegExp(
      `(<${selector}[^>]*?)\\s*${attribute}\\s*=\\s*["'][^"']*["']`,
      'gi'
    );

    return content.replace(regex, `$1 ${attribute}="${fix.replacement}"`);
  }

  private applyContentFix(content: string, fix: SuggestedFix): string {
    // Extract element selector from target
    const selector = fix.target;
    
    // Find opening and closing tags and replace content
    const regex = new RegExp(
      `(<${selector}[^>]*>)([^<]*?)(</${selector}>)`,
      'gi'
    );

    return content.replace(regex, `$1${fix.replacement}$3`);
  }

  private extractFilePath(target: string): string {
    // Extract file path from target (format: "file.html:line:col" or "file.html")
    return target.split(':')[0] || target;
  }

  private extractLineNumber(target: string): number {
    // Extract line number from target (format: "file.html:line:col")
    const parts = target.split(':');
    const lineStr = parts[1];
    return parts.length > 1 && lineStr ? parseInt(lineStr, 10) - 1 : 0; // Convert to 0-based
  }

  private async createBackup(filePath: string): Promise<void> {
    const backupPath = path.join(
      path.dirname(filePath),
      this.backupDir,
      `${path.basename(filePath)}.${Date.now()}.bak`
    );

    await fs.ensureDir(path.dirname(backupPath));
    await fs.copy(filePath, backupPath);
  }

  async restoreFromBackup(originalPath: string, backupPath: string): Promise<void> {
    await fs.copy(backupPath, originalPath);
  }

  async cleanupBackups(targetPath: string, olderThanDays = 7): Promise<void> {
    const backupDir = path.join(targetPath, this.backupDir);
    
    if (!(await fs.pathExists(backupDir))) {
      return;
    }

    const files = await fs.readdir(backupDir);
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);

    for (const file of files) {
      const filePath = path.join(backupDir, file);
      const stats = await fs.stat(filePath);
      
      if (stats.mtime.getTime() < cutoffTime) {
        await fs.remove(filePath);
      }
    }
  }

  async generateDiff(original: string, modified: string): Promise<string> {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');
    
    const diff: string[] = [];
    let i = 0;
    let j = 0;

    while (i < originalLines.length || j < modifiedLines.length) {
      if (i < originalLines.length && j < modifiedLines.length) {
        if (originalLines[i] === modifiedLines[j]) {
          diff.push(` ${originalLines[i]}`);
          i++;
          j++;
        } else {
          diff.push(`-${originalLines[i]}`);
          diff.push(`+${modifiedLines[j]}`);
          i++;
          j++;
        }
      } else if (i < originalLines.length) {
        diff.push(`-${originalLines[i]}`);
        i++;
      } else {
        diff.push(`+${modifiedLines[j]}`);
        j++;
      }
    }

    return diff.join('\n');
  }
}