import Groq from 'groq-sdk';
import { ModelSelection, AIPromptContext } from '../utils/types';

export class GroqClient {
  private client: Groq;
  private defaultModel: string;

  constructor(apiKey: string, defaultModel = 'llama3-8b-8192') {
    this.client = new Groq({
      apiKey: apiKey
    });
    this.defaultModel = defaultModel;
  }

  async generateFixSuggestion(context: AIPromptContext): Promise<string> {
    const prompt = this.buildPrompt(context);
    
    try {
      const response = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(context.issueType)
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.defaultModel,
        temperature: 0.3,
        max_tokens: 1024
      });

      return response.choices[0]?.message?.content || 'No suggestion available';
    } catch (error) {
      console.error('Groq API error:', error);
      throw new Error(`Failed to generate AI suggestion: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async isHealthy(): Promise<boolean> {
    try {
      const response = await this.client.chat.completions.create({
        messages: [
          {
            role: 'user',
            content: 'Hello'
          }
        ],
        model: this.defaultModel,
        max_tokens: 10
      });

      return response.choices.length > 0;
    } catch (error) {
      console.error('Groq health check failed:', error);
      return false;
    }
  }

  private buildPrompt(context: AIPromptContext): string {
    return `
File Type: ${context.fileType}
Issue Type: ${context.issueType}
Issue Description: ${context.issue.message}
Current Code:
\`\`\`${context.fileType}
${context.codeSnippet}
\`\`\`

Surrounding Context:
\`\`\`${context.fileType}
${context.surrounding}
\`\`\`

${context.designTokens ? `
Design Tokens Available:
${JSON.stringify(context.designTokens, null, 2)}
` : ''}

Please provide a specific fix for this issue. Return only the corrected code snippet without explanation unless specifically needed for context.
`;
  }

  private getSystemPrompt(issueType: string): string {
    const basePrompt = `You are an expert web developer and accessibility specialist. Your task is to provide specific, minimal fixes for code issues.`;

    const typeSpecificPrompts = {
      structural: `${basePrompt} Focus on HTML structure, semantic correctness, and valid markup.`,
      accessibility: `${basePrompt} Focus on WCAG 2.2 AA compliance, screen reader compatibility, and inclusive design.`,
      seo: `${basePrompt} Focus on search engine optimization, meta tags, semantic HTML, and structured data.`,
      security: `${basePrompt} Focus on preventing XSS, CSRF, and other web security vulnerabilities.`,
      performance: `${basePrompt} Focus on optimizing load times, reducing bundle size, and improving Core Web Vitals.`,
      i18n: `${basePrompt} Focus on internationalization best practices and locale-aware implementations.`,
      'design-system': `${basePrompt} Focus on design system consistency and token compliance.`
    };

    return typeSpecificPrompts[issueType as keyof typeof typeSpecificPrompts] || basePrompt;
  }

  selectModel(inputLength: number, prioritizeSpeed = false): ModelSelection {
    // Simple model selection based on input length and speed requirements
    if (prioritizeSpeed || inputLength < 1000) {
      return {
        model: 'llama3-8b-8192',
        provider: 'groq',
        maxTokens: 1024,
        temperature: 0.3,
        cost: 0.1,
        latency: 200
      };
    } else if (inputLength < 5000) {
      return {
        model: 'llama3-70b-8192',
        provider: 'groq',
        maxTokens: 2048,
        temperature: 0.3,
        cost: 0.5,
        latency: 500
      };
    } else {
      return {
        model: 'llama3-8b-8192', // Fallback to faster model for very long inputs
        provider: 'groq',
        maxTokens: 1024,
        temperature: 0.3,
        cost: 0.1,
        latency: 200
      };
    }
  }

  async generateAltText(imageSrc: string, imageContext?: string): Promise<string> {
    const prompt = `Generate appropriate alt text for an image with src="${imageSrc}"${imageContext ? ` in the context: ${imageContext}` : ''}. 
    
Guidelines:
- Be descriptive but concise (under 150 characters)
- Focus on the content and purpose of the image
- If it's decorative, return empty string
- If it's a logo/icon, mention that specifically

Return only the alt text without quotes or explanation.`;

    try {
      const response = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an accessibility expert specializing in image alt text generation.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.defaultModel,
        temperature: 0.3,
        max_tokens: 100
      });

      return response.choices[0]?.message?.content?.trim() || 'Image';
    } catch (error) {
      console.error('Failed to generate alt text:', error);
      return 'Image'; // Fallback
    }
  }

  async generateMetaDescription(pageContent: string, title?: string): Promise<string> {
    const prompt = `Generate an SEO-friendly meta description for a web page.

Page Title: ${title || 'Not provided'}
Page Content Sample:
${pageContent.substring(0, 500)}...

Requirements:
- 150-160 characters maximum
- Include primary keywords
- Be compelling and descriptive
- Avoid duplicate content

Return only the meta description without quotes.`;

    try {
      const response = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an SEO expert specializing in meta descriptions and web content optimization.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.defaultModel,
        temperature: 0.4,
        max_tokens: 150
      });

      return response.choices[0]?.message?.content?.trim() || 'Web page description';
    } catch (error) {
      console.error('Failed to generate meta description:', error);
      return 'Web page description'; // Fallback
    }
  }
}