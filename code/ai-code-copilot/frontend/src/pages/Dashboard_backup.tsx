import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { 
  Upload, 
  Scan, 
  Wrench, 
  FileText, 
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import { clsx } from 'clsx';

import FileTree from '../components/FileTree';
import IssuesTable from '../components/IssuesTable';
import DiffViewer from '../components/DiffViewer';
import AdvancedStatistics from '../components/AdvancedStatistics';
import SimpleStatistics from '../components/SimpleStatistics';
import DemoDataButton from '../components/DemoDataButton';
import { useAppStore, useIssueStats } from '../store';
import ApiService from '../services/api';
import { ScanRequest } from '../types';

const Dashboard: React.FC = () => {
  const {
    selectedFiles,
    currentScanResult,
    isScanning,
    setIsScanning,
    addScanResult,
    setCurrentScanResult,
    activeTab,
    setActiveTab,
    filteredIssues,
    selectedIssues,
    fixResults,
    addFixResult,
    setSelectedDiff,
    setShowDiffViewer,
    showDiffViewer
  } = useAppStore();

  const stats = useIssueStats();
  const [statsView, setStatsView] = React.useState<'simple' | 'advanced'>('advanced');

  // Check API health on mount
  const { data: healthData, error: healthError } = useQuery({
    queryKey: ['health'],
    queryFn: ApiService.getHealth,
    refetchInterval: 30000, // Check every 30 seconds
    retry: 3,
  });

  const { data: statusData } = useQuery({
    queryKey: ['status'],
    queryFn: ApiService.getStatus,
    enabled: !!healthData?.status, // Only fetch if health check passes
  });

  useEffect(() => {
    if (healthError) {
      toast.error('Unable to connect to AI Code Copilot API. Please check if the backend is running.');
    }
  }, [healthError]);

  const handleScanFiles = async () => {
    if (selectedFiles.length === 0) {
      toast.warning('Please select files to scan');
      return;
    }

    if (selectedFiles.length > 200) {
      toast.error('Too many files selected. Maximum 200 files allowed.');
      return;
    }

    setIsScanning(true);
    
    try {
      // Create scan request
      const scanRequest: ScanRequest = {
        files: selectedFiles.map(filePath => ({
          path: filePath,
          content: '', // In a real app, you'd read the file content
          size: 0, // File size would be calculated
          type: getFileType(filePath),
          lastModified: new Date()
        })),
        options: {
          includeDesignTokens: true,
          enableAISuggestions: true,
          categories: ['accessibility', 'seo', 'security', 'performance', 'structural', 'style'],
          maxIssues: 1000
        }
      };

      const result = await ApiService.scanFiles(scanRequest);
      
      addScanResult(result);
      setCurrentScanResult(result);
      setActiveTab('issues');
      
      toast.success(`Scan completed! Found ${result.summary.totalIssues} issues in ${result.summary.totalFiles} files.`);
      
    } catch (error) {
      console.error('Scan failed:', error);
      toast.error(error instanceof Error ? error.message : 'Scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const getFileType = (filePath: string): 'html' | 'jsx' | 'tsx' | 'css' => {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'jsx':
        return 'jsx';
      case 'tsx':
        return 'tsx';
      case 'css':
        return 'css';
      case 'html':
      case 'htm':
      default:
        return 'html';
    }
  };

  const handleGenerateFixes = async () => {
    if (selectedIssues.length === 0) {
      toast.warning('Please select issues to fix');
      return;
    }

    // Get the actual issue objects for the selected IDs
    const selectedIssueObjects = filteredIssues.filter(issue => selectedIssues.includes(issue.id));

    if (selectedIssueObjects.length === 0) {
      toast.warning('No valid issues selected');
      return;
    }

    try {
      const fixRequest = {
        issueIds: selectedIssueObjects.map(issue => issue.id),
        issues: selectedIssueObjects, // Send full issue objects instead of just IDs
        options: {
          useAI: true,
          enableAI: true,
          applyAutomatically: false,
          backupOriginal: true
        }
      };

      const result = await ApiService.generateFixes(fixRequest);
      
      // Store the fix result
      addFixResult(result);
      
      // If there are fixes, show the first one in the diff viewer
      if (result.applied && result.applied.length > 0) {
        const firstFix = result.applied[0];
        setSelectedDiff({
          issueId: selectedIssueObjects[0]?.id || 'unknown',
          original: firstFix.originalCode || '// Original code not available',
          fixed: firstFix.fixedCode || '// No fix suggestion available'
        });
        setShowDiffViewer(true);
        setActiveTab('fixes'); // Switch to fixes tab
      }
      
      toast.success(`Generated ${result.applied.length} fix suggestions!`);
      
    } catch (error) {
      console.error('Fix generation failed:', error);
      toast.error(error instanceof Error ? error.message : 'Fix generation failed.');
    }
  };

  return (
    <div className="flex h-full">
      {/* Conditional Layout: Full-width for stats, sidebar for others */}
      {activeTab === 'stats' ? (
        /* Full-width Stats Layout */
        <div className="flex-1 flex flex-col h-full">
          {/* Stats Tab Navigation */}
          <div className="flex border-b border-gray-200 bg-white">
            <button
              onClick={() => setActiveTab('files')}
              className="px-4 py-3 text-sm font-medium transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            >
              <FileText size={16} className="inline mr-2" />
              Files
            </button>
            <button
              onClick={() => setActiveTab('issues')}
              className="px-4 py-3 text-sm font-medium transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            >
              <AlertTriangle size={16} className="inline mr-2" />
              Issues
              {filteredIssues.length > 0 && (
                <span className="ml-1 px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                  {filteredIssues.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('fixes')}
              className="px-4 py-3 text-sm font-medium transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            >
              <Wrench size={16} className="inline mr-2" />
              Fixes
              {fixResults.length > 0 && (
                <span className="ml-1 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                  {fixResults.reduce((total, result) => total + result.applied.length, 0)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className="px-4 py-3 text-sm font-medium transition-colors text-blue-600 border-b-2 border-blue-600 bg-blue-50"
            >
              <BarChart3 size={16} className="inline mr-2" />
              Stats
            </button>
          </div>

          {/* Full-width Stats Content */}
          <div className="flex-1 overflow-hidden">
            {currentScanResult && currentScanResult.issues.length > 0 ? (
              <div className="h-full flex flex-col">
                {/* Stats View Toggle */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
                  <h3 className="text-lg font-semibold text-gray-900">Analytics & Statistics</h3>
                  <div className="flex bg-gray-100 rounded-lg p-1">
                    <button
                      onClick={() => setStatsView('simple')}
                      className={clsx(
                        'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                        statsView === 'simple'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      )}
                    >
                      Simple
                    </button>
                    <button
                      onClick={() => setStatsView('advanced')}
                      className={clsx(
                        'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                        statsView === 'advanced'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      )}
                    >
                      Advanced
                    </button>
                  </div>
                </div>
                
                {/* Stats Content */}
                <div className="flex-1 overflow-hidden">
                  {statsView === 'advanced' ? (
                    <AdvancedStatistics />
                  ) : (
                    <SimpleStatistics />
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">Analytics & Statistics</p>
                  <p className="text-sm">No data available for statistics</p>
                  <p className="text-xs text-gray-400">Run a scan to see comprehensive analytics</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Sidebar Layout for Files, Issues, Fixes */
        <>
          {/* Sidebar */}
          <div className="w-80 border-r border-gray-200 bg-white flex flex-col">
            {/* Tab Navigation */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('files')}
                className={clsx(
                  "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                  activeTab === 'files'
                    ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                )}
              >
                <FileText size={16} className="inline mr-2" />
                Files
              </button>
              <button
                onClick={() => setActiveTab('issues')}
                className={clsx(
                  "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                  activeTab === 'issues'
                    ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                )}
              >
                <AlertTriangle size={16} className="inline mr-2" />
                Issues
                {filteredIssues.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                    {filteredIssues.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('fixes')}
                className={clsx(
                  "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                  activeTab === 'fixes'
                    ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                )}
              >
                <Wrench size={16} className="inline mr-2" />
                Fixes
                {fixResults.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                    {fixResults.reduce((total, result) => total + result.applied.length, 0)}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('stats')}
                className="px-4 py-3 text-sm font-medium transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              >
                <BarChart3 size={16} className="inline mr-2" />
                Stats
              </button>
            </div>
          <button
            onClick={() => setActiveTab('files')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'files'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <FileText size={16} className="inline mr-2" />
            Files
          </button>
          <button
            onClick={() => setActiveTab('issues')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'issues'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <AlertTriangle size={16} className="inline mr-2" />
            Issues
            {filteredIssues.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                {filteredIssues.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('fixes')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'fixes'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <Wrench size={16} className="inline mr-2" />
            Fixes
            {fixResults.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                {fixResults.reduce((total, result) => total + result.applied.length, 0)}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'stats'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <BarChart3 size={16} className="inline mr-2" />
            Stats
          </button>
        </div>
        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('files')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'files'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <FileText size={16} className="inline mr-2" />
            Files
          </button>
          <button
            onClick={() => setActiveTab('issues')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors relative",
              activeTab === 'issues'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <AlertTriangle size={16} className="inline mr-2" />
            Issues
            {stats.total > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                {stats.total}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('fixes')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors relative",
              activeTab === 'fixes'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <Wrench size={16} className="inline mr-2" />
            Fixes
            {fixResults.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                {fixResults.reduce((total, result) => total + result.applied.length, 0)}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={clsx(
              "flex-1 px-4 py-3 text-sm font-medium transition-colors",
              activeTab === 'stats'
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <BarChart3 size={16} className="inline mr-2" />
            Stats
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'files' && <FileTree />}
          {activeTab === 'issues' && (
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Issue Summary</h3>
              
              {currentScanResult ? (
                <div className="space-y-4">
                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-red-50 rounded-lg">
                      <div className="text-lg font-bold text-red-600">{stats.critical + stats.high}</div>
                      <div className="text-xs text-red-600">Critical + High</div>
                    </div>
                    <div className="p-3 bg-yellow-50 rounded-lg">
                      <div className="text-lg font-bold text-yellow-600">{stats.medium}</div>
                      <div className="text-xs text-yellow-600">Medium</div>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="text-lg font-bold text-blue-600">{stats.low}</div>
                      <div className="text-xs text-blue-600">Low</div>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <div className="text-lg font-bold text-gray-600">{stats.info}</div>
                      <div className="text-xs text-gray-600">Info</div>
                    </div>
                  </div>

                  {/* Category Breakdown */}
                  <div>
                    <h4 className="text-xs font-medium text-gray-700 mb-2">By Category</h4>
                    <div className="space-y-2">
                      {Object.entries(stats.byCategory).map(([category, count]) => (
                        <div key={category} className="flex justify-between text-sm">
                          <span className="capitalize text-gray-600">{category}</span>
                          <span className="font-medium">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-4 border-t border-gray-200">
                    <button
                      onClick={handleGenerateFixes}
                      disabled={stats.total === 0}
                      className={clsx(
                        "w-full flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        stats.total > 0
                          ? "bg-green-600 text-white hover:bg-green-700"
                          : "bg-gray-100 text-gray-400 cursor-not-allowed"
                      )}
                    >
                      <Wrench size={16} className="mr-2" />
                      Generate Fixes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Scan size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No scan results yet</p>
                  <p className="text-xs">Run a scan to see issues</p>
                </div>
              )}
            </div>
          )}
          {activeTab === 'fixes' && (
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Generated Fixes</h3>
              
              {fixResults.length > 0 ? (
                <div className="space-y-4">
                  {fixResults.map((fixResult, resultIndex) => (
                    <div key={resultIndex} className="space-y-2">
                      <h4 className="text-xs font-medium text-gray-700">
                        Fix Session {resultIndex + 1}
                      </h4>
                      
                      {fixResult.applied.map((fix, fixIndex) => (
                        <button
                          key={fixIndex}
                          onClick={() => {
                            setSelectedDiff({
                              issueId: fix.issueId,
                              original: fix.originalCode,
                              fixed: fix.fixedCode
                            });
                            setShowDiffViewer(true);
                          }}
                          className="w-full text-left p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-900">
                              Fix #{fixIndex + 1}
                            </span>
                            <span className={clsx(
                              "px-2 py-1 text-xs rounded-full",
                              fix.confidence >= 0.8 
                                ? "bg-green-100 text-green-800"
                                : fix.confidence >= 0.6
                                ? "bg-yellow-100 text-yellow-800" 
                                : "bg-red-100 text-red-800"
                            )}>
                              {Math.round(fix.confidence * 100)}% confidence
                            </span>
                          </div>
                          
                          <p className="text-xs text-gray-600 mb-2">
                            {fix.explanation}
                          </p>
                          
                          <div className="flex items-center text-xs text-gray-500">
                            <span className={clsx(
                              "mr-2 px-1.5 py-0.5 rounded",
                              fix.aiGenerated 
                                ? "bg-purple-100 text-purple-700"
                                : "bg-gray-100 text-gray-700"
                            )}>
                              {fix.aiGenerated ? 'AI Generated' : 'Static'}
                            </span>
                            <span>Click to view diff</span>
                          </div>
                        </button>
                      ))}
                      
                      {fixResult.failed && fixResult.failed.length > 0 && (
                        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg">
                          <p className="text-xs text-red-600 font-medium mb-1">
                            Failed Fixes: {fixResult.failed.length}
                          </p>
                          {fixResult.failed.map((failure, idx) => (
                            <p key={idx} className="text-xs text-red-500">
                              Issue {failure.issueId}: {failure.error}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Wrench size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No fixes generated yet</p>
                  <p className="text-xs">Generate fixes from the Issues tab</p>
                </div>
              )}
            </div>
          )}
          {activeTab === 'stats' && (
            <div className="h-full flex flex-col">
              {currentScanResult && currentScanResult.issues.length > 0 ? (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Stats View Toggle */}
                  <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
                    <h3 className="text-lg font-semibold text-gray-900">Analytics & Statistics</h3>
                    <div className="flex bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => setStatsView('simple')}
                        className={clsx(
                          'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                          statsView === 'simple'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        Simple
                      </button>
                      <button
                        onClick={() => setStatsView('advanced')}
                        className={clsx(
                          'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                          statsView === 'advanced'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        Advanced
                      </button>
                    </div>
                  </div>
                  
                  {/* Stats Content */}
                  <div className="flex-1 overflow-hidden">
                    {statsView === 'advanced' ? (
                      <AdvancedStatistics />
                    ) : (
                      <SimpleStatistics />
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Analytics & Statistics</p>
                    <p className="text-sm">No data available for statistics</p>
                    <p className="text-xs text-gray-400">Run a scan to see comprehensive analytics</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Button */}
        {activeTab === 'files' && (
          <div className="p-4 border-t border-gray-200">
            <button
              onClick={handleScanFiles}
              disabled={selectedFiles.length === 0 || isScanning}
              className={clsx(
                "w-full flex items-center justify-center px-4 py-3 rounded-md text-sm font-medium transition-colors",
                selectedFiles.length > 0 && !isScanning
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              )}
            >
              {isScanning ? (
                <>
                  <div className="animate-spin mr-2 h-4 w-4 border-2 border-gray-300 border-t-white rounded-full" />
                  Scanning...
                </>
              ) : (
                <>
                  <Scan size={16} className="mr-2" />
                  Scan {selectedFiles.length} File{selectedFiles.length !== 1 ? 's' : ''}
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className={clsx(
        "flex-1 flex flex-col",
        activeTab === 'stats' ? "ml-0" : ""
      )}>
        {/* Status Bar */}
        <div className="h-12 bg-gray-50 border-b border-gray-200 flex items-center justify-between px-4">
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            {statusData && (
              <>
                <div className="flex items-center space-x-1">
                  <CheckCircle size={14} className="text-green-500" />
                  <span>API Connected</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Clock size={14} />
                  <span>Last scan: {currentScanResult ? new Date(currentScanResult.timestamp).toLocaleTimeString() : 'Never'}</span>
                </div>
                {statusData.limits?.aiEnabled && (
                  <div className="flex items-center space-x-1">
                    <TrendingUp size={14} className="text-blue-500" />
                    <span>AI Enabled</span>
                  </div>
                )}
              </>
            )}
          </div>
          
          <div className="text-sm text-gray-500">
            v{statusData?.version || '1.0.0'}
          </div>
        </div>

        {/* Content Area */}
        <div className={clsx(
          "flex-1 overflow-hidden relative",
          activeTab === 'stats' ? "bg-gray-50" : "bg-white"
        )}>
          {showDiffViewer && <DiffViewer />}
          {activeTab === 'stats' ? (
            // Full-width stats view
            <div className="h-full w-full">
              {currentScanResult && currentScanResult.issues.length > 0 ? (
                <div className="h-full flex flex-col">
                  {/* Stats View Toggle */}
                  <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
                    <h3 className="text-lg font-semibold text-gray-900">Analytics & Statistics</h3>
                    <div className="flex bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => setStatsView('simple')}
                        className={clsx(
                          'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                          statsView === 'simple'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        Simple
                      </button>
                      <button
                        onClick={() => setStatsView('advanced')}
                        className={clsx(
                          'px-3 py-1 text-sm font-medium rounded-md transition-colors',
                          statsView === 'advanced'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        Advanced
                      </button>
                    </div>
                  </div>
                  
                  {/* Stats Content - Full width */}
                  <div className="flex-1 overflow-hidden">
                    {statsView === 'advanced' ? (
                      <AdvancedStatistics />
                    ) : (
                      <SimpleStatistics />
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Analytics & Statistics</p>
                    <p className="text-sm">No data available for statistics</p>
                    <p className="text-xs text-gray-400">Run a scan to see comprehensive analytics</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Normal layout for other tabs
            currentScanResult ? (
              <IssuesTable />
            ) : (
              <div className="flex items-center justify-center h-full bg-white">
                <div className="text-center">
                  <Upload size={64} className="mx-auto mb-6 text-gray-300" />
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to AI Code Copilot</h2>
                  <p className="text-gray-600 mb-6 max-w-md">
                    Upload your web application files to scan for accessibility, SEO, security, 
                    and performance issues. Get AI-powered fix suggestions instantly.
                  </p>
                  <div className="space-y-2 text-sm text-gray-500">
                    <p>✓ Support for HTML, JSX, TSX, and CSS files</p>
                    <p>✓ WCAG 2.2 AA accessibility compliance</p>
                    <p>✓ AI-powered fix suggestions</p>
                    <p>✓ Design token validation</p>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Diff Viewer Overlay */}
      <DiffViewer />
    </div>
  );
};

export default Dashboard;