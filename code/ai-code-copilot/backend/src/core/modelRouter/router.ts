import { ModelSelection, AIPromptContext } from '../../utils/types';
import { GroqClient } from '../../config/groqClient';
import { OpenAIClient } from '../../config/openaiClient';

type AIClient = GroqClient | OpenAIClient;

export class ModelRouter {
  private aiClient: AIClient;
  private fallbackEnabled: boolean;

  constructor(aiClient: AIClient, fallbackEnabled = true) {
    this.aiClient = aiClient;
    this.fallbackEnabled = fallbackEnabled;
  }

  async routeRequest(context: AIPromptContext): Promise<string> {
    const inputLength = this.calculateInputLength(context);
    // Model selection for future use
    this.selectOptimalModel(inputLength, context.issueType);

    try {
      // Try AI-powered fix first
      return await this.aiClient.generateFixSuggestion(context);
    } catch (error) {
      console.warn('AI model failed, attempting fallback:', error);
      
      if (this.fallbackEnabled) {
        return this.generateStaticFix(context);
      }
      
      throw error;
    }
  }

  private selectOptimalModel(inputLength: number, issueType: string): ModelSelection {
    // Route based on issue complexity and input size
    const complexIssues = ['accessibility', 'security', 'design-system'];
    const prioritizeSpeed = !complexIssues.includes(issueType);

    return this.aiClient.selectModel(inputLength, prioritizeSpeed);
  }

  private calculateInputLength(context: AIPromptContext): number {
    return (
      context.codeSnippet.length +
      context.surrounding.length +
      context.issue.message.length +
      (context.designTokens ? JSON.stringify(context.designTokens).length : 0)
    );
  }

  private generateStaticFix(context: AIPromptContext): string {
    // Static rule-based fixes as fallback
    switch (context.issueType) {
      case 'accessibility':
        return this.generateAccessibilityFix(context);
      case 'seo':
        return this.generateSEOFix(context);
      case 'security':
        return this.generateSecurityFix(context);
      case 'performance':
        return this.generatePerformanceFix(context);
      case 'structural':
        return this.generateStructuralFix(context);
      case 'i18n':
        return this.generateI18nFix();
      default:
        return 'Unable to generate automatic fix. Manual intervention required.';
    }
  }

  private generateAccessibilityFix(context: AIPromptContext): string {
    const rule = context.issue.rule;
    
    switch (rule) {
      case 'img-alt':
        if (context.codeSnippet.includes('<img')) {
          return context.codeSnippet.replace(
            /<img([^>]*?)(?:\s+alt\s*=\s*["'][^"']*["'])?([^>]*?)>/gi,
            '<img$1 alt="Image description needed"$2>'
          );
        }
        break;
        
      case 'html-lang':
        if (context.codeSnippet.includes('<html')) {
          return context.codeSnippet.replace(
            /<html([^>]*?)>/gi,
            '<html$1 lang="en">'
          );
        }
        break;
        
      default:
        return `Apply accessibility fix for rule: ${rule}`;
    }
    
    return context.codeSnippet;
  }

  private generateSEOFix(context: AIPromptContext): string {
    const rule = context.issue.rule;
    
    switch (rule) {
      case 'title-required':
        return '<title>Page Title</title>';
        
      case 'meta-description':
        return '<meta name="description" content="Page description">';
        
      case 'single-h1':
        return context.codeSnippet.replace(
          /<h1([^>]*?)>/gi,
          (match, attrs, offset) => {
            // Only convert non-first h1 tags
            const beforeMatch = context.codeSnippet.substring(0, offset);
            const h1Count = (beforeMatch.match(/<h1[^>]*?>/gi) || []).length;
            return h1Count > 0 ? `<h2${attrs}>` : match;
          }
        );
        
      default:
        return `Apply SEO fix for rule: ${rule}`;
    }
  }

  private generateSecurityFix(context: AIPromptContext): string {
    const rule = context.issue.rule;
    
    switch (rule) {
      case 'safe-blank-target':
        return context.codeSnippet.replace(
          /<a([^>]*?)target\s*=\s*["']_blank["']([^>]*?)>/gi,
          (match, beforeTarget, afterTarget) => {
            const hasRel = /rel\s*=\s*["']([^"']*)["']/i.test(beforeTarget + afterTarget);
            if (hasRel) {
              return match.replace(
                /rel\s*=\s*["']([^"']*)["']/gi,
                (_relMatch, relValue) => `rel="${relValue} noopener"`
              );
            } else {
              return `<a${beforeTarget}target="_blank"${afterTarget} rel="noopener">`;
            }
          }
        );
        
      default:
        return `Apply security fix for rule: ${rule}`;
    }
  }

  private generatePerformanceFix(context: AIPromptContext): string {
    const rule = context.issue.rule;
    
    switch (rule) {
      case 'img-lazy-loading':
        return context.codeSnippet.replace(
          /<img([^>]*?)>/gi,
          '<img$1 loading="lazy">'
        );
        
      default:
        return `Apply performance fix for rule: ${rule}`;
    }
  }

  private generateStructuralFix(context: AIPromptContext): string {
    const rule = context.issue.rule;
    
    switch (rule) {
      case 'doctype-required':
        return '<!DOCTYPE html>';
        
      case 'unique-ids':
        const idMatch = context.codeSnippet.match(/id\s*=\s*["']([^"']*)["']/i);
        if (idMatch) {
          const originalId = idMatch[1];
          const newId = `${originalId}-${Math.random().toString(36).substr(2, 9)}`;
          return context.codeSnippet.replace(
            /id\s*=\s*["']([^"']*)["']/gi,
            `id="${newId}"`
          );
        }
        break;
        
      default:
        return `Apply structural fix for rule: ${rule}`;
    }
    
    return context.codeSnippet;
  }

  private generateI18nFix(): string {
    // i18n fixes typically require manual intervention
    return 'Consider extracting this text into a translation file or using an i18n library.';
  }

  async checkModelHealth(): Promise<{ ai: boolean }> {
    const results = {
      ai: false
    };

    try {
      results.ai = await this.aiClient.isHealthy();
    } catch (error) {
      console.error('Health check failed for AI client:', error);
    }

    return results;
  }
}