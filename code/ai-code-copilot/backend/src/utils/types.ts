export interface ScanIssue {
  id: string;
  type: IssueType;
  category: IssueCategory;
  severity: IssueSeverity;
  message: string;
  description: string;
  file: string;
  line?: number;
  column?: number;
  element?: string;
  rule: string;
  fixable: boolean;
  suggestedFix?: SuggestedFix;
}

export interface SuggestedFix {
  type: 'replace' | 'insert' | 'delete' | 'attribute' | 'content';
  target: string;
  original?: string;
  replacement: string;
  rationale: string;
  confidence: number;
  aiGenerated: boolean;
}

export interface ScanResult {
  summary: ScanSummary;
  issues: ScanIssue[];
  files: FileAnalysis[];
  timestamp: string;
  duration: number;
}

export interface ScanSummary {
  totalFiles: number;
  totalIssues: number;
  issuesByCategory: Record<IssueCategory, number>;
  issuesBySeverity: Record<IssueSeverity, number>;
  fixableIssues: number;
  performanceScore?: number;
  accessibilityScore?: number;
  seoScore?: number;
  securityScore?: number;
}

export interface FileAnalysis {
  path: string;
  type: FileType;
  size: number;
  lines: number;
  issues: number;
  processed: boolean;
  error?: string;
}

export type IssueType = 
  | 'structural'
  | 'accessibility' 
  | 'seo'
  | 'security'
  | 'performance'
  | 'i18n'
  | 'design-system';

export type IssueCategory = IssueType;

export type IssueSeverity = 'error' | 'warning' | 'info';

export type FileType = 'html' | 'jsx' | 'tsx' | 'css' | 'unknown';

export interface ScanOptions {
  targetPath: string;
  includePatterns?: string[];
  excludePatterns?: string[];
  maxFiles?: number;
  maxFileSize?: number;
  enableAI?: boolean;
  designTokens?: DesignTokens;
  rules?: RuleConfiguration;
}

export interface RuleConfiguration {
  structural?: boolean;
  accessibility?: boolean;
  seo?: boolean;
  security?: boolean;
  performance?: boolean;
  i18n?: boolean;
  designSystem?: boolean;
}

export interface DesignTokens {
  colors: Record<string, string>;
  typography: {
    fontFamilies: string[];
    fontSizes: Record<string, string>;
    lineHeights: Record<string, string>;
  };
  spacing: Record<string, string>;
  breakpoints: Record<string, string>;
  components?: Record<string, ComponentToken>;
}

export interface ComponentToken {
  allowedProps?: string[];
  requiredProps?: string[];
  variants?: string[];
  maxChildren?: number;
}

export interface FixResult {
  applied: SuggestedFix[];
  failed: Array<{ fix: SuggestedFix; error: string }>;
  filesModified: string[];
  summary: {
    totalFixes: number;
    successfulFixes: number;
    failedFixes: number;
  };
}

export interface CacheEntry<T = any> {
  key: string;
  data: T;
  timestamp: number;
  ttl: number;
}

export interface ModelSelection {
  model: string;
  provider: 'groq';
  maxTokens: number;
  temperature: number;
  cost: number;
  latency: number;
}

export interface AIPromptContext {
  fileType: FileType;
  issueType: IssueType;
  codeSnippet: string;
  surrounding: string;
  designTokens?: DesignTokens;
  issue: ScanIssue;
}

export interface VerificationResult {
  before: ScanSummary;
  after: ScanSummary;
  improvements: {
    issuesFixed: number;
    percentageImprovement: number;
    categoryImprovements: Record<IssueCategory, number>;
    scoreImprovements: {
      performance?: number;
      accessibility?: number;
      seo?: number;
      security?: number;
    };
  };
}

export interface RedactionResult {
  content: string;
  redactedCount: number;
  redactedTypes: string[];
}

export interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  context?: Record<string, any>;
}