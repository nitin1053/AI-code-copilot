import { Request, Response } from 'express';
import { ModelRouter } from '../../core/modelRouter/router';
import { OpenAIClient } from '../../config/openaiClient';
import { FileWriter } from '../../utils/fileWriter';
import { logger } from '../../config/logger';
import { SuggestedFix, FixResult, AIPromptContext } from '../../utils/types';

export class FixController {
  private modelRouter: ModelRouter;
  private fileWriter: FileWriter;
  private openAIClient: OpenAIClient;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY || '';
    this.openAIClient = new OpenAIClient(apiKey, 'gpt-4');
    this.modelRouter = new ModelRouter(this.openAIClient);
    this.fileWriter = new FileWriter();
  }

  async generateFixes(req: Request, res: Response): Promise<void> {
    try {
      const { issues, issueIds, targetPath, options = {} } = req.body;

      // Prioritize full issues array over issueIds for better context
      let issuesArray: any[] = [];
      
      if (issues && Array.isArray(issues)) {
        issuesArray = issues;
        logger.info('Using full issue objects for better context', { issueCount: issues.length });
      } else if (issueIds && Array.isArray(issueIds)) {
        // Create basic issue objects from IDs - this is a fallback
        issuesArray = issueIds.map(id => ({
          id,
          file: 'unknown.html',
          fixable: true,
          rule: 'unknown-rule',
          type: 'unknown',
          message: 'Issue details not available',
          line: 1,
          column: 1,
          element: '<div>Code context not available</div>'
        }));
        logger.warn('Using fallback issue objects - limited context available', { issueCount: issueIds.length });
      } else {
        res.status(400).json({
          error: 'Either issues array or issueIds array is required'
        });
        return;
      }

      logger.info('Generating fixes', { issueCount: issuesArray.length, targetPath });

      const fixes: SuggestedFix[] = [];

      for (const issue of issuesArray) {
        try {
          if (!issue.fixable) {
            continue;
          }

          // Build comprehensive context for AI using real issue data
          const context: AIPromptContext = {
            fileType: this.extractFileType(issue.file || ''),
            issueType: issue.category || this.mapRuleToCategory(issue.rule || issue.type),
            codeSnippet: issue.element || issue.context?.current || issue.code || '',
            surrounding: this.buildSurroundingContext(issue), // Build context from issue data
            issue: {
              ...issue,
              message: issue.message || `${issue.rule || issue.type} violation`,
              rule: issue.rule || issue.type,
              line: issue.line || 0,
              column: issue.column || 0,
              file: issue.file || 'unknown.html',
              severity: issue.severity || 'medium'
            }
          };

          let fixSuggestion = '';
          
          if (options.enableAI !== false) {
            try {
              logger.info('Generating AI fix for issue', { 
                issueId: issue.id, 
                rule: issue.rule || issue.type,
                category: context.issueType 
              });
              
              fixSuggestion = await this.modelRouter.routeRequest(context);
              
              // Clean up the AI response to extract just the code
              fixSuggestion = this.cleanAIResponse(fixSuggestion, context);
              
            } catch (error) {
              logger.warn('AI fix generation failed, using static fix', { 
                issue: issue.id, 
                error: error instanceof Error ? error.message : 'Unknown error' 
              });
              fixSuggestion = this.generateStaticFix(issue);
            }
          } else {
            fixSuggestion = this.generateStaticFix(issue);
          }

          const fix: any = {
            issueId: issue.id,
            originalCode: issue.element || issue.context || '// Original code not available',
            fixedCode: fixSuggestion,
            explanation: `Fix for ${issue.rule || issue.type}: ${issue.message}`,
            confidence: options.enableAI !== false ? 0.85 : 0.6,
            manual: false,
            aiGenerated: options.enableAI !== false
          };

          fixes.push(fix);

        } catch (error) {
          logger.error('Error generating fix for issue', { 
            issue: issue.id, 
            error: error instanceof Error ? error.message : 'Unknown error' 
          });
        }
      }

      logger.info('Fix generation completed', { 
        totalIssues: issuesArray.length, 
        fixesGenerated: fixes.length 
      });

      // Return in the format expected by the frontend
      res.json({
        success: true,
        data: {
          applied: fixes, // Frontend expects 'applied' property
          failed: [],
          summary: {
            totalRequested: issuesArray.length,
            successfullyApplied: fixes.length,
            failed: 0
          }
        }
      });

    } catch (error) {
      logger.error('Fix generation failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      
      res.status(500).json({
        success: false,
        error: 'Fix generation failed',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  async applyFixes(req: Request, res: Response): Promise<void> {
    try {
      const { fixes, targetPath, createBackup = true } = req.body;

      if (!fixes || !Array.isArray(fixes)) {
        res.status(400).json({
          error: 'Fixes array is required'
        });
        return;
      }

      if (!targetPath) {
        res.status(400).json({
          error: 'Target path is required'
        });
        return;
      }

      logger.info('Applying fixes', { fixCount: fixes.length, targetPath });

      const result: FixResult = await this.fileWriter.applyFixes(
        targetPath,
        fixes,
        createBackup
      );

      logger.info('Fixes applied', { 
        successful: result.summary.successfulFixes,
        failed: result.summary.failedFixes,
        filesModified: result.filesModified.length
      });

      res.json(result);

    } catch (error) {
      logger.error('Fix application failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      
      res.status(500).json({
        error: 'Fix application failed',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  async previewFixes(req: Request, res: Response): Promise<void> {
    try {
      const { fixes } = req.body;

      if (!fixes || !Array.isArray(fixes)) {
        res.status(400).json({
          error: 'Fixes array is required'
        });
        return;
      }

      // Generate preview diffs for each fix
      const previews = fixes.map((fix: SuggestedFix) => ({
        fix,
        preview: {
          before: fix.original || '',
          after: fix.replacement,
          diff: this.generateSimpleDiff(fix.original || '', fix.replacement)
        }
      }));

      res.json({ previews });

    } catch (error) {
      logger.error('Fix preview failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      
      res.status(500).json({
        error: 'Fix preview failed',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  private buildSurroundingContext(issue: any): string {
    // Build context from issue data if available
    if (issue.context) {
      const { before, current, after } = issue.context;
      return [
        before ? `// Before:\n${before}` : '',
        current ? `// Current issue:\n${current}` : '',
        after ? `// After:\n${after}` : ''
      ].filter(Boolean).join('\n\n');
    }
    
    // Fallback to element/description context
    const contextParts = [];
    if (issue.element) {
      contextParts.push(`// Element with issue:\n${issue.element}`);
    }
    if (issue.description && issue.description !== issue.message) {
      contextParts.push(`// Issue description:\n${issue.description}`);
    }
    if (issue.file) {
      contextParts.push(`// File: ${issue.file} (line: ${issue.line || 'unknown'})`);
    }
    
    return contextParts.join('\n\n');
  }

  private extractFileType(filePath: string): any {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'html':
      case 'htm':
        return 'html';
      case 'jsx':
        return 'jsx';
      case 'tsx':
        return 'tsx';
      case 'css':
        return 'css';
      default:
        return 'unknown';
    }
  }

  private mapRuleToCategory(rule: string): string {
    const ruleMap: { [key: string]: string } = {
      'img-alt': 'accessibility',
      'html-lang': 'accessibility',
      'title-required': 'seo',
      'meta-description': 'seo',
      'safe-blank-target': 'security',
      'img-lazy-loading': 'performance',
      'doctype-required': 'structural',
      'unique-ids': 'structural',
      'single-h1': 'seo',
      'heading-hierarchy': 'accessibility',
      'color-contrast': 'accessibility',
      'form-labels': 'accessibility',
      'missing-alt-attribute': 'accessibility',
      'unsafe-external-link': 'security',
      'image-optimization': 'performance'
    };

    return ruleMap[rule.toLowerCase()] || 'structural';
  }

  private cleanAIResponse(response: string, context: AIPromptContext): string {
    // Remove common AI response artifacts
    let cleaned = response.trim();
    
    // Remove code block markers (```html, ```jsx, etc.)
    cleaned = cleaned.replace(/^```[\w]*\n?/gm, '');
    cleaned = cleaned.replace(/\n?```$/gm, '');
    
    // Remove common AI explanatory phrases
    const explanatoryPatterns = [
      /^(Here's the fixed code:|Fixed code:|The corrected code is:|Here is the fix:|Solution:)\s*/i,
      /^(I've fixed|I have fixed|This fixes|The fix is)\s*/i,
      /\n(This fix|This change|This corrects|This addresses|This will|Explanation:).*$/is,
      /\n(Note:|Important:|Remember:).*$/is
    ];
    
    for (const pattern of explanatoryPatterns) {
      cleaned = cleaned.replace(pattern, '');
    }
    
    // Try to extract just the relevant code block
    if (cleaned.includes('\n') && context.codeSnippet) {
      const lines = cleaned.split('\n').map(line => line.trim()).filter(Boolean);
      
      // Look for actual code lines (HTML, JSX, CSS)
      const codeLines = lines.filter(line => {
        return (
          line.startsWith('<') ||  // HTML/JSX tags
          line.includes('=') ||    // Attributes
          line.includes('{') ||    // CSS/JS
          line.includes('}') ||
          line.includes('href') ||
          line.includes('src') ||
          line.includes('alt') ||
          line.includes('class') ||
          line.includes('id') ||
          line.includes('style') ||
          line.includes('rel=') ||
          line.includes('lang=') ||
          line.includes('loading=')
        ) && !line.toLowerCase().includes('fix') &&
            !line.toLowerCase().includes('change') &&
            !line.toLowerCase().includes('correct');
      });
      
      if (codeLines.length > 0) {
        cleaned = codeLines.join('\n');
      }
    }
    
    // If still no meaningful code, fall back to static fix
    if (!cleaned || cleaned.length < 5) {
      logger.warn('AI response was too short or empty, using static fix', { 
        originalResponse: response.substring(0, 100),
        cleanedResponse: cleaned,
        issueType: context.issueType 
      });
      return this.generateStaticFix(context.issue);
    }
    
    return cleaned.trim();
  }

  private generateStaticFix(issue: any): string {
    const rule = issue.rule || issue.type || '';
    const element = issue.element || issue.context?.current || '';
    const message = issue.message || '';
    
    // Handle specific cases based on rule or message content
    if (message.toLowerCase().includes('missing alt attribute') || rule.includes('alt')) {
      if (element.includes('<img')) {
        return element.replace(/<img([^>]*?)>/gi, (match: string, attrs: string) => {
          if (attrs.includes('alt=')) {
            return match; // Already has alt
          }
          return `<img${attrs} alt="Descriptive image text">`;
        });
      }
      return element.replace('<img', '<img alt="Descriptive image text"');
    }
    
    if (message.toLowerCase().includes('missing meta description') || rule.includes('meta-description')) {
      return '<meta name="description" content="Page description for SEO">';
    }
    
    if (message.toLowerCase().includes('external link missing security') || rule.includes('external-link')) {
      if (element.includes('target="_blank"')) {
        return element.replace(/(<a[^>]*?)>/gi, (match: string) => {
          if (!match.includes('rel=')) {
            return match.replace('>', ' rel="noopener noreferrer">');
          }
          return match.replace(/rel=["']([^"']*)["']/gi, 'rel="$1 noopener noreferrer"');
        });
      }
      return element + ' rel="noopener noreferrer"';
    }

    // Fallback to rule-based fixes
    switch (rule) {
      case 'img-alt':
      case 'Missing Alt Attribute':
        if (element.includes('<img')) {
          return element.replace(/<img([^>]*?)>/gi, (match: string, attrs: string) => {
            if (attrs.includes('alt=')) {
              return match; // Already has alt, just return as is
            }
            return `<img${attrs} alt="Descriptive text for image">`;
          });
        }
        return 'alt="Descriptive text for image"';
        
      case 'html-lang':
        if (element.includes('<html')) {
          return element.replace(/<html([^>]*?)>/gi, (match: string, attrs: string) => {
            if (attrs.includes('lang=')) {
              return match; // Already has lang
            }
            return `<html${attrs} lang="en">`;
          });
        }
        return element + ' lang="en"';
        
      case 'title-required':
      case 'Missing Meta Description':
        return '<title>Page Title</title>';
        
      case 'meta-description':
        return '<meta name="description" content="Page description">';
        
      case 'Unsafe External Link':
      case 'safe-blank-target':
        if (element.includes('target="_blank"')) {
          return element.replace(/(<a[^>]*?)>/gi, (match: string) => {
            if (match.includes('rel=')) {
              return match.replace(/rel=["']([^"']*)["']/gi, 'rel="$1 noopener noreferrer"');
            } else {
              return match.replace('>', ' rel="noopener noreferrer">');
            }
          });
        }
        return element + ' rel="noopener noreferrer"';
        
      case 'Heading Hierarchy':
        // Fix heading hierarchy issues
        if (element.includes('<h')) {
          const headingMatch = element.match(/<h([1-6])[^>]*>/i);
          if (headingMatch) {
            const currentLevel = parseInt(headingMatch[1]);
            const suggestedLevel = Math.max(1, currentLevel - 1);
            return element.replace(/<h[1-6]/gi, `<h${suggestedLevel}`).replace(/<\/h[1-6]>/gi, `</h${suggestedLevel}>`);
          }
        }
        return element;
        
      case 'Image Optimization':
        if (element.includes('<img')) {
          return element.replace(/<img([^>]*?)>/gi, (match: string, attrs: string) => {
            if (!attrs.includes('loading=')) {
              return `<img${attrs} loading="lazy">`;
            }
            return match;
          });
        }
        return element + ' loading="lazy"';
        
      case 'color-contrast':
      case 'Color Contrast':
        return '/* Ensure color contrast ratio is at least 4.5:1 for normal text, 3:1 for large text */\ncolor: #000000; /* High contrast color */';
        
      case 'form-labels':
      case 'Form Labels':
        if (element.includes('<input')) {
          const idMatch = element.match(/id=["']([^"']*)["']/);
          const id = idMatch ? idMatch[1] : 'input-' + Math.random().toString(36).substr(2, 9);
          
          return `<label for="${id}">Input Label</label>\n${element.replace(/id=["'][^"']*["']/, `id="${id}"`)}`;
        }
        return element;
        
      case 'doctype-required':
        return '<!DOCTYPE html>';
        
      default:
        // Try to provide a meaningful fix based on the issue message
        if (issue.message) {
          if (issue.message.toLowerCase().includes('alt')) {
            return element.replace(/<img([^>]*?)>/gi, '<img$1 alt="Image description">');
          }
          if (issue.message.toLowerCase().includes('lang')) {
            return element + ' lang="en"';
          }
          if (issue.message.toLowerCase().includes('title')) {
            return '<title>Page Title</title>';
          }
          if (issue.message.toLowerCase().includes('contrast')) {
            return 'color: #000000; /* Improve color contrast */';
          }
        }
        
        return element || `/* Fix needed for: ${issue.message || 'Unknown issue'} */`;
    }
  }

  private generateSimpleDiff(before: string, after: string): string {
    const beforeLines = before.split('\n');
    const afterLines = after.split('\n');
    
    const diff: string[] = [];
    
    beforeLines.forEach(line => {
      diff.push(`- ${line}`);
    });
    
    afterLines.forEach(line => {
      diff.push(`+ ${line}`);
    });
    
    return diff.join('\n');
  }
}