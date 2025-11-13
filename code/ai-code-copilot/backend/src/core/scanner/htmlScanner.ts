import * as cheerio from 'cheerio';
import { ScanIssue } from '../../utils/types';

export class HTMLScanner {
  private idCounter = 0;

  private generateUniqueId(prefix: string): string {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substr(2, 9);
    return `${prefix}-${timestamp}-${++this.idCounter}-${randomSuffix}`;
  }

  async scan(content: string, filePath: string): Promise<ScanIssue[]> {
    const issues: ScanIssue[] = [];
    
    try {
      const $ = cheerio.load(content);
      
      // Structural issues
      issues.push(...this.checkStructuralIssues($, filePath));
      
      // Accessibility issues  
      issues.push(...this.checkAccessibilityIssues($, filePath));
      
      // SEO issues
      issues.push(...this.checkSEOIssues($, filePath));
      
      // Security issues
      issues.push(...this.checkSecurityIssues($, filePath));
      
      // Performance issues
      issues.push(...this.checkPerformanceIssues($, filePath));
      
      // i18n issues
      issues.push(...this.checkI18nIssues($, filePath));
      
    } catch (error) {
      issues.push({
        id: this.generateUniqueId('parse-error'),
        type: 'structural',
        category: 'structural',
        severity: 'error',
        message: 'Failed to parse HTML',
        description: `HTML parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        file: filePath,
        rule: 'html-parse',
        fixable: false
      });
    }
    
    return issues;
  }

  private checkStructuralIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];
    
    // Check for duplicate IDs
    const ids = new Set<string>();
    $('[id]').each((_, element) => {
      const id = $(element).attr('id');
      if (id) {
        if (ids.has(id)) {
          issues.push({
            id: `duplicate-id-${id}`,
            type: 'structural',
            category: 'structural',
            severity: 'error',
            message: `Duplicate ID: ${id}`,
            description: 'IDs must be unique within a document',
            file: filePath,
            element: $(element).prop('tagName')?.toLowerCase(),
            rule: 'unique-ids',
            fixable: true,
            suggestedFix: {
              type: 'attribute',
              target: `${$(element).prop('tagName')?.toLowerCase()}@id`,
              replacement: `${id}-${Math.random().toString(36).substr(2, 9)}`,
              rationale: 'Generate unique ID to resolve duplicate',
              confidence: 0.9,
              aiGenerated: false
            }
          });
        }
        ids.add(id);
      }
    });

    // Check for invalid nesting
    $('p').each((_, element) => {
      const $p = $(element);
      const nestedBlockElements = $p.find('div, p, h1, h2, h3, h4, h5, h6, section, article, aside, header, footer, main, nav');
      
      if (nestedBlockElements.length > 0) {
        issues.push({
          id: this.generateUniqueId('invalid-nesting-p'),
          type: 'structural',
          category: 'structural',
          severity: 'warning',
          message: 'Block elements nested inside paragraph',
          description: 'Paragraph elements cannot contain block-level elements',
          file: filePath,
          element: 'p',
          rule: 'valid-nesting',
          fixable: true,
          suggestedFix: {
            type: 'replace',
            target: $p.toString(),
            original: $p.toString(),
            replacement: $p.toString().replace('<p', '<div').replace('</p>', '</div>'),
            rationale: 'Replace <p> with <div> to allow block-level children',
            confidence: 0.8,
            aiGenerated: false
          }
        });
      }
    });

    // Check for missing DOCTYPE
    if (!$.root().toString().includes('<!DOCTYPE')) {
      issues.push({
        id: 'missing-doctype',
        type: 'structural',
        category: 'structural',
        severity: 'warning',
        message: 'Missing DOCTYPE declaration',
        description: 'HTML documents should start with a DOCTYPE declaration',
        file: filePath,
        rule: 'doctype-required',
        fixable: true,
        suggestedFix: {
          type: 'insert',
          target: `${filePath}:1:0`,
          replacement: '<!DOCTYPE html>',
          rationale: 'Add HTML5 DOCTYPE declaration',
          confidence: 0.9,
          aiGenerated: false
        }
      });
    }

    return issues;
  }

  private checkAccessibilityIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];

    // Check for images without alt text
    $('img').each((_, element) => {
      const $img = $(element);
      const alt = $img.attr('alt');
      const src = $img.attr('src') || '';
      
      if (alt === undefined) {
        issues.push({
          id: this.generateUniqueId('missing-alt'),
          type: 'accessibility',
          category: 'accessibility', 
          severity: 'error',
          message: 'Image missing alt attribute',
          description: 'All images must have alt attributes for screen readers',
          file: filePath,
          element: 'img',
          rule: 'img-alt',
          fixable: true,
          suggestedFix: {
            type: 'attribute',
            target: 'img@alt',
            replacement: src.includes('icon') || src.includes('logo') ? 'Icon' : 'Image description needed',
            rationale: 'Add descriptive alt text for accessibility',
            confidence: 0.6,
            aiGenerated: true
          }
        });
      } else if (alt.trim() === '') {
        issues.push({
          id: this.generateUniqueId('empty-alt'),
          type: 'accessibility',
          category: 'accessibility',
          severity: 'warning', 
          message: 'Image has empty alt attribute',
          description: 'Empty alt attributes should only be used for decorative images',
          file: filePath,
          element: 'img',
          rule: 'img-alt',
          fixable: true,
          suggestedFix: {
            type: 'attribute',
            target: 'img@alt',
            replacement: 'Image description needed',
            rationale: 'Add descriptive alt text unless image is purely decorative',
            confidence: 0.5,
            aiGenerated: true
          }
        });
      }
    });

    // Check for missing lang attribute
    if (!$('html').attr('lang')) {
      issues.push({
        id: 'missing-lang',
        type: 'accessibility',
        category: 'accessibility',
        severity: 'error',
        message: 'Missing lang attribute on html element',
        description: 'The html element must have a lang attribute for screen readers',
        file: filePath,
        element: 'html',
        rule: 'html-lang',
        fixable: true,
        suggestedFix: {
          type: 'attribute',
          target: 'html@lang',
          replacement: 'en',
          rationale: 'Add language attribute for accessibility',
          confidence: 0.8,
          aiGenerated: false
        }
      });
    }

    // Check for heading hierarchy
    const headings = $('h1, h2, h3, h4, h5, h6').toArray();
    let prevLevel = 0;
    
    headings.forEach((heading) => {
      const tagElement = heading as cheerio.TagElement;
      const level = parseInt(tagElement.tagName.charAt(1));
      
      if (level > prevLevel + 1) {
        issues.push({
          id: this.generateUniqueId('heading-skip'),
          type: 'accessibility',
          category: 'accessibility',
          severity: 'warning',
          message: `Heading level skipped from h${prevLevel} to h${level}`,
          description: 'Heading levels should not skip levels for proper document outline',
          file: filePath,
          element: tagElement.tagName.toLowerCase(),
          rule: 'heading-order',
          fixable: true,
          suggestedFix: {
            type: 'replace',
            target: $(heading).toString(),
            original: $(heading).toString(),
            replacement: $(heading).toString().replace(`<h${level}`, `<h${prevLevel + 1}`).replace(`</h${level}>`, `</h${prevLevel + 1}>`),
            rationale: 'Fix heading hierarchy by adjusting heading level',
            confidence: 0.7,
            aiGenerated: false
          }
        });
      }
      
      prevLevel = level;
    });

    return issues;
  }

  private checkSEOIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];

    // Check for missing title
    if ($('title').length === 0) {
      issues.push({
        id: 'missing-title',
        type: 'seo',
        category: 'seo',
        severity: 'error',
        message: 'Missing page title',
        description: 'Every page should have a descriptive title',
        file: filePath,
        rule: 'title-required',
        fixable: true,
        suggestedFix: {
          type: 'insert',
          target: 'head',
          replacement: '<title>Page Title</title>',
          rationale: 'Add page title for SEO and user experience',
          confidence: 0.6,
          aiGenerated: true
        }
      });
    }

    // Check for missing meta description
    if ($('meta[name="description"]').length === 0) {
      issues.push({
        id: 'missing-meta-description',
        type: 'seo',
        category: 'seo',
        severity: 'warning',
        message: 'Missing meta description',
        description: 'Meta description helps search engines understand page content',
        file: filePath,
        rule: 'meta-description',
        fixable: true,
        suggestedFix: {
          type: 'insert',
          target: 'head',
          replacement: '<meta name="description" content="Page description">',
          rationale: 'Add meta description for better SEO',
          confidence: 0.6,
          aiGenerated: true
        }
      });
    }

    // Check for multiple h1 tags
    const h1Count = $('h1').length;
    if (h1Count > 1) {
      issues.push({
        id: 'multiple-h1',
        type: 'seo',
        category: 'seo',
        severity: 'warning',
        message: `Multiple h1 tags found (${h1Count})`,
        description: 'Pages should typically have only one h1 tag',
        file: filePath,
        element: 'h1',
        rule: 'single-h1',
        fixable: true,
        suggestedFix: {
          type: 'replace',
          target: 'h1:not(:first)',
          original: '',
          replacement: '',
          rationale: 'Convert additional h1 tags to h2 for proper hierarchy',
          confidence: 0.8,
          aiGenerated: false
        }
      });
    }

    return issues;
  }

  private checkSecurityIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];

    // Check for target="_blank" without rel="noopener"
    $('a[target="_blank"]').each((_, element) => {
      const $link = $(element);
      const rel = $link.attr('rel') || '';
      
      if (!rel.includes('noopener') && !rel.includes('noreferrer')) {
        issues.push({
          id: this.generateUniqueId('unsafe-blank-target'),
          type: 'security',
          category: 'security',
          severity: 'warning',
          message: 'target="_blank" without rel="noopener"',
          description: 'Links with target="_blank" should include rel="noopener" to prevent window.opener attacks',
          file: filePath,
          element: 'a',
          rule: 'safe-blank-target',
          fixable: true,
          suggestedFix: {
            type: 'attribute',
            target: 'a@rel',
            replacement: rel ? `${rel} noopener` : 'noopener',
            rationale: 'Add rel="noopener" for security',
            confidence: 0.9,
            aiGenerated: false
          }
        });
      }
    });

    // Check for inline event handlers
    $('*').each((_, element) => {
      const tagElement = element as cheerio.TagElement;
      const attributes = tagElement.attribs || {};
      for (const attr in attributes) {
        if (attr.startsWith('on')) {
          issues.push({
            id: this.generateUniqueId(`inline-event-${attr}`),
            type: 'security',
            category: 'security',
            severity: 'warning',
            message: `Inline event handler: ${attr}`,
            description: 'Inline event handlers can be a security risk and make code harder to maintain',
            file: filePath,
            element: tagElement.tagName?.toLowerCase(),
            rule: 'no-inline-events',
            fixable: false
          });
        }
      }
    });

    return issues;
  }

  private checkPerformanceIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];

    // Check for large images without loading="lazy"
    $('img').each((_, element) => {
      const $img = $(element);
      const loading = $img.attr('loading');
      const width = parseInt($img.attr('width') || '0');
      const height = parseInt($img.attr('height') || '0');
      
      // If image is likely large and not already lazy loaded
      if ((width > 300 || height > 300) && loading !== 'lazy') {
        issues.push({
          id: this.generateUniqueId('large-image-no-lazy'),
          type: 'performance',
          category: 'performance',
          severity: 'info',
          message: 'Large image without lazy loading',
          description: 'Large images should use loading="lazy" to improve initial page load',
          file: filePath,
          element: 'img',
          rule: 'img-lazy-loading',
          fixable: true,
          suggestedFix: {
            type: 'attribute',
            target: 'img@loading',
            replacement: 'lazy',
            rationale: 'Add lazy loading for better performance',
            confidence: 0.8,
            aiGenerated: false
          }
        });
      }
    });

    // Check for missing width/height on images
    $('img').each((_, element) => {
      const $img = $(element);
      const width = $img.attr('width');
      const height = $img.attr('height');
      
      if (!width || !height) {
        issues.push({
          id: this.generateUniqueId('image-no-dimensions'),
          type: 'performance',
          category: 'performance',
          severity: 'info',
          message: 'Image missing width or height attributes',
          description: 'Images should have width and height attributes to prevent layout shift',
          file: filePath,
          element: 'img',
          rule: 'img-dimensions',
          fixable: false // Requires actual image inspection
        });
      }
    });

    return issues;
  }

  private checkI18nIssues($: cheerio.Root, filePath: string): ScanIssue[] {
    const issues: ScanIssue[] = [];

    // Check for hardcoded text that should be translatable
    $('*').each((_, element) => {
      const tagElement = element as cheerio.TagElement;
      const $el = $(element);
      const text = $el.text().trim();
      
      // Skip if element has children or is a script/style tag
      if ($el.children().length > 0 || ['script', 'style', 'meta', 'title'].includes(tagElement.tagName?.toLowerCase() || '')) {
        return;
      }
      
      // Check for English text that might need i18n
      if (text.length > 2 && /^[A-Za-z\s.,!?-]+$/.test(text)) {
        issues.push({
          id: this.generateUniqueId('hardcoded-text'),
          type: 'i18n',
          category: 'i18n',
          severity: 'info',
          message: 'Potentially hardcoded text',
          description: `Text "${text.substring(0, 50)}..." might need internationalization`,
          file: filePath,
          element: tagElement.tagName?.toLowerCase(),
          rule: 'i18n-text',
          fixable: false // Requires developer decision
        });
      }
    });

    return issues;
  }
}