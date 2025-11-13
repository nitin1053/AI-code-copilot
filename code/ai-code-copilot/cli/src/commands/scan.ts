import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { glob } from 'glob';
import * as fs from 'fs-extra';
import { table } from 'table';
import { ApiService } from '../utils/api-service';
import { FileProcessor } from '../utils/file-processor';
import { OutputFormatter } from '../utils/output-formatter';

interface ScanOptions {
  output?: string;
  format?: 'table' | 'json' | 'csv' | 'html';
  include?: string[];
  exclude?: string[];
  categories?: string[];
  severity?: string[];
  aiSuggestions?: boolean;
  designTokens?: boolean;
  maxIssues?: number;
  recursive?: boolean;
  verbose?: boolean;
}

export const scanCommand = new Command('scan')
  .description('Scan files for accessibility, SEO, security, and performance issues')
  .argument('[files...]', 'Files or directories to scan')
  .option('-o, --output <file>', 'Output file path')
  .option('-f, --format <format>', 'Output format: table, json, csv, html', 'table')
  .option('-i, --include <patterns...>', 'Include file patterns (glob)', ['**/*.{html,htm,jsx,tsx,css}'])
  .option('-e, --exclude <patterns...>', 'Exclude file patterns (glob)', ['**/node_modules/**', '**/dist/**', '**/build/**'])
  .option('-c, --categories <categories...>', 'Issue categories to scan', ['accessibility', 'seo', 'security', 'performance', 'structural', 'style'])
  .option('-s, --severity <levels...>', 'Severity levels to include', ['critical', 'high', 'medium', 'low', 'info'])
  .option('--ai-suggestions', 'Generate AI-powered fix suggestions', true)
  .option('--no-ai-suggestions', 'Disable AI-powered fix suggestions')
  .option('--design-tokens', 'Validate design token usage', true)
  .option('--no-design-tokens', 'Skip design token validation')
  .option('--max-issues <number>', 'Maximum number of issues to report', '1000')
  .option('-r, --recursive', 'Scan directories recursively', true)
  .option('-v, --verbose', 'Verbose output')
  .action(async (files: string[], options: ScanOptions) => {
    const spinner = ora('Initializing scan...').start();
    
    try {
      // Initialize API service
      const apiService = new ApiService(process.env.API_URL || 'http://localhost:5000');
      
      // Check API connectivity
      spinner.text = 'Checking API connectivity...';
      await apiService.health();
      
      // Process file arguments
      spinner.text = 'Discovering files...';
      const fileProcessor = new FileProcessor();
      const filesToScan = await fileProcessor.discoverFiles(files.length ? files : ['.'], {
        include: options.include || ['**/*.{html,htm,jsx,tsx,css}'],
        exclude: options.exclude || ['**/node_modules/**', '**/dist/**', '**/build/**'],
        recursive: options.recursive !== false
      });
      
      if (filesToScan.length === 0) {
        spinner.fail('No files found to scan');
        return;
      }
      
      if (filesToScan.length > 200) {
        spinner.warn(`Found ${filesToScan.length} files. Limiting to first 200 files.`);
        filesToScan.splice(200);
      }
      
      spinner.text = `Reading ${filesToScan.length} files...`;
      const filesWithContent = await fileProcessor.readFiles(filesToScan);
      
      // Prepare scan request
      const scanRequest = {
        files: filesWithContent,
        options: {
          includeDesignTokens: options.designTokens !== false,
          enableAISuggestions: options.aiSuggestions !== false,
          categories: options.categories || ['accessibility', 'seo', 'security', 'performance', 'structural', 'style'],
          maxIssues: parseInt(String(options.maxIssues || '1000'))
        }
      };
      
      // Perform scan
      spinner.text = 'Scanning files for issues...';
      const scanResult = await apiService.scanFiles(scanRequest);
      
      spinner.succeed(`Scan completed! Found ${scanResult.summary.totalIssues} issues in ${scanResult.summary.totalFiles} files`);
      
      // Filter issues by severity
      let issues = scanResult.issues;
      if (options.severity && options.severity.length > 0) {
        issues = issues.filter((issue: any) => options.severity!.includes(issue.severity));
      }
      
      // Output results
      const formatter = new OutputFormatter();
      const output = await formatter.format(scanResult, {
        format: options.format || 'table',
        includeStats: true,
        includeSuggestions: options.aiSuggestions !== false,
        severityFilter: options.severity
      });
      
      if (options.output) {
        await fs.writeFile(options.output, output);
        console.log(chalk.green(`Results saved to: ${options.output}`));
      } else {
        console.log(output);
      }
      
      // Print summary
      console.log(chalk.cyan('\n📊 Scan Summary:'));
      console.log(chalk.gray(`   Total Files: ${scanResult.summary.totalFiles}`));
      console.log(chalk.gray(`   Total Issues: ${scanResult.summary.totalIssues}`));
      console.log(chalk.red(`   Critical: ${scanResult.summary.criticalIssues}`));
      console.log(chalk.yellow(`   High: ${scanResult.summary.highIssues}`));
      console.log(chalk.blue(`   Medium: ${scanResult.summary.mediumIssues}`));
      console.log(chalk.gray(`   Low: ${scanResult.summary.lowIssues}`));
      console.log(chalk.gray(`   Info: ${scanResult.summary.infoIssues}`));
      
      // Performance stats
      if (options.verbose) {
        console.log(chalk.cyan('\n⚡ Performance:'));
        console.log(chalk.gray(`   Scan Time: ${scanResult.performance.scanTime}ms`));
        if (scanResult.performance.aiProcessingTime) {
          console.log(chalk.gray(`   AI Processing: ${scanResult.performance.aiProcessingTime}ms`));
        }
        console.log(chalk.gray(`   Cache Hits: ${scanResult.performance.cacheHits}`));
      }
      
      // Exit with error code if critical/high issues found
      const criticalHighCount = scanResult.summary.criticalIssues + scanResult.summary.highIssues;
      if (criticalHighCount > 0) {
        console.log(chalk.red(`\n❌ Found ${criticalHighCount} critical/high severity issues`));
        process.exit(1);
      } else {
        console.log(chalk.green('\n✅ No critical or high severity issues found'));
      }
      
    } catch (error) {
      spinner.fail('Scan failed');
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : 'Unknown error');
      
      if (options.verbose && error instanceof Error) {
        console.error(chalk.gray('\nStack trace:'));
        console.error(chalk.gray(error.stack));
      }
      
      process.exit(1);
    }
  });