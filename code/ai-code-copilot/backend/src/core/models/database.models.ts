export interface ScanSession {
  id: string;
  created_at: Date;
  updated_at: Date;
  file_count: number;
  total_issues: number;
  status: 'scanning' | 'completed' | 'failed';
  metadata?: any;
}

export interface ScannedFile {
  id: string;
  session_id: string;
  file_path: string;
  file_type?: string;
  file_size?: number;
  content_hash?: string;
  scan_date: Date;
  issue_count: number;
  status: 'pending' | 'scanned' | 'error';
}

export interface Issue {
  id: string;
  file_id: string;
  session_id: string;
  rule: string;
  severity: 'error' | 'warning' | 'info';
  category?: string;
  message?: string;
  element?: string;
  line_number?: number;
  column_number?: number;
  context_before?: string;
  context_after?: string;
  created_at: Date;
}

export interface Fix {
  id: string;
  issue_id: string;
  session_id: string;
  original_code?: string;
  fixed_code?: string;
  explanation?: string;
  ai_confidence?: number;
  is_applied: boolean;
  applied_at?: Date;
  created_at: Date;
}

export interface ProjectStatistics {
  id: string;
  session_id: string;
  total_files: number;
  total_issues: number;
  total_fixes: number;
  fixes_applied: number;
  accessibility_issues: number;
  seo_issues: number;
  performance_issues: number;
  security_issues: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateScanSessionData {
  id: string;
  file_count?: number;
  metadata?: any;
}

export interface CreateScannedFileData {
  id: string;
  session_id: string;
  file_path: string;
  file_type?: string;
  file_size?: number;
  content_hash?: string;
}

export interface CreateIssueData {
  id: string;
  file_id: string;
  session_id: string;
  rule: string;
  severity?: 'error' | 'warning' | 'info';
  category?: string;
  message?: string;
  element?: string;
  line_number?: number;
  column_number?: number;
  context_before?: string;
  context_after?: string;
}

export interface CreateFixData {
  id: string;
  issue_id: string;
  session_id: string;
  original_code?: string;
  fixed_code?: string;
  explanation?: string;
  ai_confidence?: number;
}

export interface UpdateProjectStatisticsData {
  total_files?: number;
  total_issues?: number;
  total_fixes?: number;
  fixes_applied?: number;
  accessibility_issues?: number;
  seo_issues?: number;
  performance_issues?: number;
  security_issues?: number;
}