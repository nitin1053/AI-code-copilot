// Core types for the AI Code Copilot application

export interface ScanFile {
  path: string;
  content: string;
  size: number;
  type: 'html' | 'jsx' | 'tsx' | 'css';
  lastModified: Date;
}

export interface ScanRequest {
  files: ScanFile[];
  options?: {
    includeDesignTokens?: boolean;
    enableAISuggestions?: boolean;
    categories?: IssueCategory[];
    maxIssues?: number;
  };
}

export type IssueCategory = 
  | 'accessibility' 
  | 'seo' 
  | 'security' 
  | 'performance' 
  | 'structural' 
  | 'style';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Issue {
  id: string;
  file: string;
  line: number;
  column: number;
  category: IssueCategory;
  severity: IssueSeverity;
  type: string;
  message: string;
  description: string;
  element?: string;
  context?: {
    before: string;
    current: string;
    after: string;
  };
  suggestion?: AISuggestion;
  designTokenViolation?: DesignTokenViolation;
}

export interface AISuggestion {
  fix: string;
  explanation: string;
  confidence: number;
  alternative?: string;
  references?: string[];
}

export interface DesignTokenViolation {
  property: string;
  currentValue: string;
  suggestedToken: string;
  suggestedValue: string;
}

export interface ScanResult {
  id: string;
  timestamp: string;
  files: ScanFile[];
  issues: Issue[];
  summary: {
    totalFiles: number;
    totalIssues: number;
    criticalIssues: number;
    highIssues: number;
    mediumIssues: number;
    lowIssues: number;
    infoIssues: number;
    categoryCounts: Record<IssueCategory, number>;
  };
  performance: {
    scanTime: number;
    aiProcessingTime?: number;
    cacheHits: number;
  };
}

export interface FixRequest {
  issueIds: string[];
  issues?: Issue[]; // Optional full issue objects for better context
  options?: {
    useAI?: boolean;
    applyAutomatically?: boolean;
    backupOriginal?: boolean;
  };
}

export interface FixSuggestion {
  issueId: string;
  originalCode: string;
  fixedCode: string;
  explanation: string;
  confidence: number;
  manual: boolean;
  aiGenerated: boolean;
}

export interface FixResult {
  id: string;
  timestamp: string;
  applied: FixSuggestion[];
  failed: {
    issueId: string;
    error: string;
  }[];
  summary: {
    totalRequested: number;
    successfullyApplied: number;
    failed: number;
    backupsCreated?: number;
  };
}

export interface DesignToken {
  name: string;
  value: string;
  type: 'color' | 'spacing' | 'typography' | 'shadow' | 'border' | 'other';
  category: string;
  description?: string;
  aliases?: string[];
}

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: FileNode[];
  isSelected?: boolean;
  isExpanded?: boolean;
  issueCount?: number;
}

export interface AppState {
  // File management
  selectedFiles: string[];
  fileTree: FileNode[];
  currentFile?: string;
  
  // Scanning
  scanResults: ScanResult[];
  currentScanResult?: ScanResult;
  isScanning: boolean;
  
  // Issues
  selectedIssues: string[];
  filteredIssues: Issue[];
  issueFilters: {
    categories: IssueCategory[];
    severities: IssueSeverity[];
    searchTerm: string;
  };
  
  // Fixing
  fixResults: FixResult[];
  isFixing: boolean;
  
  // UI State
  sidebarCollapsed: boolean;
  activeTab: 'files' | 'issues' | 'fixes' | 'stats';
  showDiffViewer: boolean;
  selectedDiff?: {
    issueId: string;
    original: string;
    fixed: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, any>;
}