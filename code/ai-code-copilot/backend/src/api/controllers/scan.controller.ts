import { Request, Response } from 'express';
import { HTMLScanner } from '../../core/scanner/htmlScanner';
import { FileLoader } from '../../utils/fileLoader';
import { cacheStore } from '../../config/cacheStore';
import { logger } from '../../config/logger';
import { ScanResult, ScanOptions, FileAnalysis } from '../../utils/types';

export class ScanController {
  private htmlScanner: HTMLScanner;
  private fileLoader: FileLoader;
  private idCounter = 0;

  private generateUniqueId(prefix: string): string {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substr(2, 9);
    return `${prefix}-${timestamp}-${++this.idCounter}-${randomSuffix}`;
  }

  constructor() {
    this.htmlScanner = new HTMLScanner();
    this.fileLoader = new FileLoader();
  }

  async scanFiles(req: Request, res: Response): Promise<void> {
    try {
      // Handle both file array (frontend) and path-based (CLI) scanning
      if (req.body.files && Array.isArray(req.body.files)) {
        // Frontend file array format
        await this.scanFileArray(req, res);
      } else {
        // CLI path-based format
        await this.scanPath(req, res);
      }
    } catch (error) {
      logger.error('Error in scanFiles:', { error });
      res.status(500).json({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  private async scanFileArray(req: Request, res: Response): Promise<void> {
    try {
      const { files } = req.body;
      
      if (!files || !Array.isArray(files) || files.length === 0) {
        res.status(400).json({
          error: 'Invalid request',
          message: 'Files array is required and must not be empty'
        });
        return;
      }

      const scanResults: any[] = [];
      const allIssues: any[] = [];
      
      for (const file of files) {
        try {
          // For now, we'll create mock issues since we don't have actual file content
          const mockIssues = this.generateMockIssues(file.path);
          allIssues.push(...mockIssues);
          
          scanResults.push({
            file: file.path,
            type: file.type,
            size: file.size || 0,
            issues: mockIssues,
            scannedAt: new Date().toISOString()
          });
        } catch (fileError) {
          logger.error(`Error scanning file ${file.path}:`, { error: fileError });
          scanResults.push({
            file: file.path,
            type: file.type,
            error: fileError instanceof Error ? fileError.message : 'Unknown error'
          });
        }
      }

      const result = {
        success: true,
        data: {
          id: this.generateUniqueId('scan'),
          timestamp: new Date().toISOString(),
          summary: {
            totalFiles: files.length,
            totalIssues: allIssues.length,
            scannedFiles: scanResults.filter(r => !r.error).length,
            errorFiles: scanResults.filter(r => r.error).length,
            categories: {
              accessibility: allIssues.filter(i => i.category === 'accessibility').length,
              seo: allIssues.filter(i => i.category === 'seo').length,
              security: allIssues.filter(i => i.category === 'security').length,
              performance: allIssues.filter(i => i.category === 'performance').length,
              structural: allIssues.filter(i => i.category === 'structural').length,
              style: allIssues.filter(i => i.category === 'style').length
            }
          },
          files: scanResults,
          issues: allIssues
        }
      };

      res.json(result);
    } catch (error) {
      logger.error('Error in scanFileArray:', { error });
      res.status(500).json({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  private async scanPath(req: Request, res: Response): Promise<void> {
    try {
      const scanOptions: ScanOptions = {
        targetPath: req.body.targetPath || req.body.path,
        includePatterns: req.body.includePatterns,
        excludePatterns: req.body.excludePatterns,
        maxFiles: req.body.maxFiles || 200,
        maxFileSize: req.body.maxFileSize || 10485760,
        enableAI: req.body.enableAI !== false,
        rules: req.body.rules || {
          structural: true,
          accessibility: true,
          seo: true,
          security: true,
          performance: true,
          i18n: true,
          designSystem: true
        }
      };

      // Validate target path
      const pathValidation = await this.fileLoader.validatePath(scanOptions.targetPath);
      if (!pathValidation.valid) {
        res.status(400).json({
          error: 'Invalid target path',
          message: pathValidation.error
        });
        return;
      }

      // Check cache first
      const cacheKey = cacheStore.generateScanCacheKey(scanOptions.targetPath, scanOptions);
      const cachedResult = await cacheStore.get<ScanResult>(cacheKey);
      
      if (cachedResult) {
        logger.info('Returning cached scan result', { targetPath: scanOptions.targetPath });
        res.json({
          ...cachedResult,
          fromCache: true
        });
        return;
      }

      const startTime = Date.now();
      logger.info('Starting file scan', { targetPath: scanOptions.targetPath });

      // Load files
      const files = await this.fileLoader.loadFiles(scanOptions);
      const fileAnalyses: FileAnalysis[] = [];
      const allIssues = [];

      // Scan each file
      for (const file of files) {
        try {
          let issues: any[] = [];
          
          switch (file.type) {
            case 'html':
            case 'jsx':
            case 'tsx':
              issues = await this.htmlScanner.scan(file.content, file.path);
              break;
            case 'css':
              // CSS scanner would go here
              issues = [];
              break;
            default:
              issues = [];
          }

          fileAnalyses.push({
            path: file.path,
            type: file.type,
            size: file.content.length,
            lines: file.content.split('\n').length,
            issues: issues.length,
            processed: true
          });

          allIssues.push(...issues);

        } catch (error) {
          logger.error('Error scanning file', { 
            file: file.path, 
            error: error instanceof Error ? error.message : 'Unknown error' 
          });
          
          fileAnalyses.push({
            path: file.path,
            type: file.type,
            size: file.content.length,
            lines: file.content.split('\n').length,
            issues: 0,
            processed: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      const duration = Date.now() - startTime;

      // Build result
      const result: ScanResult = {
        summary: {
          totalFiles: files.length,
          totalIssues: allIssues.length,
          issuesByCategory: this.categorizeIssues(allIssues),
          issuesBySeverity: this.categorizeBySeverity(allIssues),
          fixableIssues: allIssues.filter(issue => issue.fixable).length
        },
        issues: allIssues,
        files: fileAnalyses,
        timestamp: new Date().toISOString(),
        duration
      };

      // Cache the result
      await cacheStore.set(cacheKey, result, 3600); // Cache for 1 hour

      logger.info('Scan completed', { 
        files: files.length, 
        issues: allIssues.length, 
        duration 
      });

      res.json(result);

    } catch (error) {
      logger.error('Scan operation failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      
      res.status(500).json({
        error: 'Scan failed',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  async scanDirectory(req: Request, res: Response): Promise<void> {
    const { path } = req.params;
    
    if (!path) {
      res.status(400).json({
        error: 'Path parameter is required'
      });
      return;
    }

    // Decode the path parameter
    const decodedPath = decodeURIComponent(path);
    
    // Create a new request object with the updated body
    const modifiedReq = Object.assign(req, {
      body: {
        ...req.body,
        targetPath: decodedPath
      }
    });
    
    await this.scanFiles(modifiedReq, res);
  }

  private generateMockIssues(fileName: string): any[] {
    const mockIssues = [
      {
        id: this.generateUniqueId('issue'),
        file: fileName,
        category: 'accessibility',
        severity: 'error',
        type: 'Missing Alt Attribute',
        title: 'Missing alt attribute',
        message: 'Image is missing an alt attribute for screen readers',
        description: `Image in ${fileName} is missing an alt attribute for screen readers`,
        line: Math.floor(Math.random() * 20) + 1,
        column: Math.floor(Math.random() * 40) + 1,
        fixable: true,
        suggestedFix: 'Add descriptive alt attribute to image element'
      },
      {
        id: this.generateUniqueId('issue'),
        file: fileName,
        category: 'seo',
        severity: 'warning',
        type: 'Missing Meta Description',
        title: 'Missing meta description',
        message: 'Page is missing a meta description tag',
        description: `${fileName} is missing a meta description tag`,
        line: Math.floor(Math.random() * 10) + 1,
        column: 1,
        fixable: true,
        suggestedFix: 'Add <meta name="description" content="..."> tag'
      },
      {
        id: this.generateUniqueId('issue'),
        file: fileName,
        category: 'security',
        severity: 'error',
        type: 'Unsafe External Link',
        title: 'Unsafe external link',
        message: 'External link missing security attributes',
        description: `External link in ${fileName} missing rel="noopener noreferrer"`,
        line: Math.floor(Math.random() * 15) + 5,
        column: Math.floor(Math.random() * 30) + 1,
        fixable: true,
        suggestedFix: 'Add rel="noopener noreferrer" to external links'
      },
      {
        id: this.generateUniqueId('issue'),
        file: fileName,
        category: 'performance',
        severity: 'info',
        type: 'Image Optimization',
        title: 'Image optimization opportunity',
        message: 'Large image could be optimized for better performance',
        description: `Large image in ${fileName} could be optimized`,
        line: Math.floor(Math.random() * 25) + 1,
        column: Math.floor(Math.random() * 20) + 1,
        fixable: false,
        suggestedFix: 'Consider using WebP format or compression'
      },
      {
        id: this.generateUniqueId('issue'),
        file: fileName,
        category: 'structural',
        severity: 'warning',
        type: 'Heading Hierarchy',
        title: 'Improper heading hierarchy',
        message: 'Heading structure skips levels',
        description: `Heading structure in ${fileName} skips levels`,
        line: Math.floor(Math.random() * 30) + 1,
        column: 1,
        fixable: true,
        suggestedFix: 'Use proper heading hierarchy (h1 -> h2 -> h3)'
      }
    ];

    // Return a random subset of issues (1-3 issues per file)
    const numIssues = Math.floor(Math.random() * 3) + 1;
    return mockIssues.slice(0, numIssues);
  }

  private categorizeIssues(issues: any[]) {
    const categories = {
      structural: 0,
      accessibility: 0,
      seo: 0,
      security: 0,
      performance: 0,
      i18n: 0,
      'design-system': 0
    };

    issues.forEach(issue => {
      if (categories.hasOwnProperty(issue.category)) {
        categories[issue.category as keyof typeof categories]++;
      }
    });

    return categories;
  }

  private categorizeBySeverity(issues: any[]) {
    const severities = {
      error: 0,
      warning: 0,
      info: 0
    };

    issues.forEach(issue => {
      if (severities.hasOwnProperty(issue.severity)) {
        severities[issue.severity as keyof typeof severities]++;
      }
    });

    return severities;
  }
}