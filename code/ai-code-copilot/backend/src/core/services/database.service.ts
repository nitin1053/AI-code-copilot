import { v4 as uuidv4 } from 'uuid';
import database from '../../config/database';
import { logger } from '../../config/logger';
import {
  ScanSession,
  ScannedFile,
  Issue,
  Fix,
  ProjectStatistics,
  CreateScanSessionData,
  CreateScannedFileData,
  CreateIssueData,
  CreateFixData,
  UpdateProjectStatisticsData
} from '../models/database.models';

export class DatabaseService {
  // Scan Session operations
  async createScanSession(data: Partial<CreateScanSessionData> = {}): Promise<ScanSession> {
    const sessionId = data.id || uuidv4();
    
    await database.query(
      `INSERT INTO scan_sessions (id, file_count, metadata) VALUES (?, ?, ?)`,
      [sessionId, data.file_count || 0, JSON.stringify(data.metadata || {})]
    );

    const session = await database.queryOne<ScanSession>(
      `SELECT * FROM scan_sessions WHERE id = ?`,
      [sessionId]
    );

    if (!session) {
      throw new Error('Failed to create scan session');
    }

    logger.info('Created scan session', { sessionId });
    return session;
  }

  async getScanSession(id: string): Promise<ScanSession | null> {
    return await database.queryOne<ScanSession>(
      `SELECT * FROM scan_sessions WHERE id = ?`,
      [id]
    );
  }

  async updateScanSession(id: string, updates: Partial<ScanSession>): Promise<void> {
    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    
    await database.query(
      `UPDATE scan_sessions SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [...values, id]
    );

    logger.info('Updated scan session', { sessionId: id, updates });
  }

  // Scanned File operations
  async createScannedFile(data: CreateScannedFileData): Promise<ScannedFile> {
    await database.query(
      `INSERT INTO scanned_files (id, session_id, file_path, file_type, file_size, content_hash) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.id, data.session_id, data.file_path, data.file_type, data.file_size, data.content_hash]
    );

    const file = await database.queryOne<ScannedFile>(
      `SELECT * FROM scanned_files WHERE id = ?`,
      [data.id]
    );

    if (!file) {
      throw new Error('Failed to create scanned file');
    }

    logger.debug('Created scanned file', { fileId: data.id, filePath: data.file_path });
    return file;
  }

  async getScannedFilesBySession(sessionId: string): Promise<ScannedFile[]> {
    return await database.query<ScannedFile>(
      `SELECT * FROM scanned_files WHERE session_id = ? ORDER BY scan_date DESC`,
      [sessionId]
    );
  }

  async updateScannedFile(id: string, updates: Partial<ScannedFile>): Promise<void> {
    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    
    await database.query(
      `UPDATE scanned_files SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  }

  // Issue operations
  async createIssue(data: CreateIssueData): Promise<Issue> {
    await database.query(
      `INSERT INTO issues (id, file_id, session_id, rule, severity, category, message, element, line_number, column_number, context_before, context_after) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.file_id,
        data.session_id,
        data.rule,
        data.severity || 'warning',
        data.category,
        data.message,
        data.element,
        data.line_number,
        data.column_number,
        data.context_before,
        data.context_after
      ]
    );

    const issue = await database.queryOne<Issue>(
      `SELECT * FROM issues WHERE id = ?`,
      [data.id]
    );

    if (!issue) {
      throw new Error('Failed to create issue');
    }

    logger.debug('Created issue', { issueId: data.id, rule: data.rule });
    return issue;
  }

  async getIssuesBySession(sessionId: string): Promise<Issue[]> {
    return await database.query<Issue>(
      `SELECT * FROM issues WHERE session_id = ? ORDER BY created_at DESC`,
      [sessionId]
    );
  }

  async getIssuesByFile(fileId: string): Promise<Issue[]> {
    return await database.query<Issue>(
      `SELECT * FROM issues WHERE file_id = ? ORDER BY line_number ASC`,
      [fileId]
    );
  }

  async getIssueById(id: string): Promise<Issue | null> {
    return await database.queryOne<Issue>(
      `SELECT * FROM issues WHERE id = ?`,
      [id]
    );
  }

  // Fix operations
  async createFix(data: CreateFixData): Promise<Fix> {
    await database.query(
      `INSERT INTO fixes (id, issue_id, session_id, original_code, fixed_code, explanation, ai_confidence) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.issue_id,
        data.session_id,
        data.original_code,
        data.fixed_code,
        data.explanation,
        data.ai_confidence
      ]
    );

    const fix = await database.queryOne<Fix>(
      `SELECT * FROM fixes WHERE id = ?`,
      [data.id]
    );

    if (!fix) {
      throw new Error('Failed to create fix');
    }

    logger.debug('Created fix', { fixId: data.id, issueId: data.issue_id });
    return fix;
  }

  async getFixesBySession(sessionId: string): Promise<Fix[]> {
    return await database.query<Fix>(
      `SELECT * FROM fixes WHERE session_id = ? ORDER BY created_at DESC`,
      [sessionId]
    );
  }

  async getFixByIssue(issueId: string): Promise<Fix | null> {
    return await database.queryOne<Fix>(
      `SELECT * FROM fixes WHERE issue_id = ?`,
      [issueId]
    );
  }

  async applyFix(id: string): Promise<void> {
    await database.query(
      `UPDATE fixes SET is_applied = TRUE, applied_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    logger.info('Applied fix', { fixId: id });
  }

  // Statistics operations
  async createOrUpdateStatistics(sessionId: string, data: UpdateProjectStatisticsData): Promise<ProjectStatistics> {
    // Check if statistics already exist
    const existing = await database.queryOne<ProjectStatistics>(
      `SELECT * FROM project_statistics WHERE session_id = ?`,
      [sessionId]
    );

    if (existing) {
      // Update existing
      const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
      const values = Object.values(data);
      
      await database.query(
        `UPDATE project_statistics SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?`,
        [...values, sessionId]
      );
    } else {
      // Create new
      const id = uuidv4();
      await database.query(
        `INSERT INTO project_statistics (id, session_id, total_files, total_issues, total_fixes, fixes_applied, accessibility_issues, seo_issues, performance_issues, security_issues) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          sessionId,
          data.total_files || 0,
          data.total_issues || 0,
          data.total_fixes || 0,
          data.fixes_applied || 0,
          data.accessibility_issues || 0,
          data.seo_issues || 0,
          data.performance_issues || 0,
          data.security_issues || 0
        ]
      );
    }

    const stats = await database.queryOne<ProjectStatistics>(
      `SELECT * FROM project_statistics WHERE session_id = ?`,
      [sessionId]
    );

    if (!stats) {
      throw new Error('Failed to create/update statistics');
    }

    return stats;
  }

  async getStatistics(sessionId: string): Promise<ProjectStatistics | null> {
    return await database.queryOne<ProjectStatistics>(
      `SELECT * FROM project_statistics WHERE session_id = ?`,
      [sessionId]
    );
  }

  // Bulk operations
  async createMultipleIssues(issues: CreateIssueData[]): Promise<void> {
    if (issues.length === 0) return;

    const values = issues.map(issue => [
      issue.id,
      issue.file_id,
      issue.session_id,
      issue.rule,
      issue.severity || 'warning',
      issue.category,
      issue.message,
      issue.element,
      issue.line_number,
      issue.column_number,
      issue.context_before,
      issue.context_after
    ]);

    await database.query(
      `INSERT INTO issues (id, file_id, session_id, rule, severity, category, message, element, line_number, column_number, context_before, context_after) VALUES ${
        values.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')
      }`,
      values.flat()
    );

    logger.info('Created multiple issues', { count: issues.length });
  }

  async cleanup(sessionId: string): Promise<void> {
    await database.query(`DELETE FROM scan_sessions WHERE id = ?`, [sessionId]);
    logger.info('Cleaned up session data', { sessionId });
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();
export default databaseService;