import chalk from 'chalk';
import { table } from 'table';

export class OutputFormatter {
  async format(scanResult: any, options: any): Promise<string> {
    const { format = 'table' } = options;
    
    switch (format) {
      case 'json':
        return JSON.stringify(scanResult, null, 2);
      
      case 'csv':
        return this.formatCsv(scanResult.issues);
      
      case 'html':
        return this.formatHtml(scanResult);
      
      case 'table':
      default:
        return this.formatTable(scanResult.issues);
    }
  }

  private formatTable(issues: any[]): string {
    if (issues.length === 0) {
      return chalk.green('✅ No issues found!');
    }

    const data = [
      ['File', 'Line', 'Severity', 'Category', 'Type', 'Message']
    ];

    issues.forEach(issue => {
      data.push([
        issue.file.split('/').pop() || issue.file,
        `${issue.line}:${issue.column}`,
        issue.severity,
        issue.category,
        issue.type,
        issue.message.substring(0, 50) + (issue.message.length > 50 ? '...' : '')
      ]);
    });

    return table(data, {
      border: {
        topBody: '─',
        topJoin: '┬',
        topLeft: '┌',
        topRight: '┐',
        bottomBody: '─',
        bottomJoin: '┴',
        bottomLeft: '└',
        bottomRight: '┘',
        bodyLeft: '│',
        bodyRight: '│',
        bodyJoin: '│',
        joinBody: '─',
        joinLeft: '├',
        joinRight: '┤',
        joinJoin: '┼'
      }
    });
  }

  private formatCsv(issues: any[]): string {
    const headers = ['File', 'Line', 'Column', 'Severity', 'Category', 'Type', 'Message', 'Description'];
    const rows = [headers.join(',')];
    
    issues.forEach(issue => {
      const row = [
        `"${issue.file}"`,
        issue.line,
        issue.column,
        issue.severity,
        issue.category,
        `"${issue.type}"`,
        `"${issue.message.replace(/"/g, '""')}"`,
        `"${issue.description.replace(/"/g, '""')}"`
      ];
      rows.push(row.join(','));
    });
    
    return rows.join('\n');
  }

  private formatHtml(scanResult: any): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>AI Code Copilot Scan Results</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .critical { background-color: #ffebee; }
        .high { background-color: #fff3e0; }
        .medium { background-color: #fffde7; }
        .low { background-color: #e8f5e8; }
    </style>
</head>
<body>
    <h1>AI Code Copilot Scan Results</h1>
    <h2>Summary</h2>
    <p>Total Issues: ${scanResult.summary.totalIssues}</p>
    <p>Files Scanned: ${scanResult.summary.totalFiles}</p>
    
    <h2>Issues</h2>
    <table>
        <tr>
            <th>File</th>
            <th>Line</th>
            <th>Severity</th>
            <th>Category</th>
            <th>Type</th>
            <th>Message</th>
        </tr>
        ${scanResult.issues.map((issue: any) => `
        <tr class="${issue.severity}">
            <td>${issue.file}</td>
            <td>${issue.line}:${issue.column}</td>
            <td>${issue.severity}</td>
            <td>${issue.category}</td>
            <td>${issue.type}</td>
            <td>${issue.message}</td>
        </tr>
        `).join('')}
    </table>
</body>
</html>`;
  }
}