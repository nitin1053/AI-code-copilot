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
import { ScanRequest, FileNode } from '../types';

const Dashboard: React.FC = () => {
  const {
    selectedFiles,
    fileTree,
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
      // Helper function to find file in tree recursively
      const findFileInTree = (path: string, nodes: FileNode[]): FileNode | null => {
        for (const node of nodes) {
          if (node.path === path && node.type === 'file') {
            return node;
          }
          if (node.children) {
            const found = findFileInTree(path, node.children);
            if (found) return found;
          }
        }
        return null;
      };

      // Create scan files with proper structure
      const scanFiles = selectedFiles.map(filePath => {
        const fileNode = findFileInTree(filePath, fileTree);
        return {
          path: filePath,
          content: fileNode?.name || '', // Fallback to name if content not available
          size: fileNode?.size || 0,
          type: filePath.endsWith('.tsx') ? 'tsx' as const :
                filePath.endsWith('.jsx') ? 'jsx' as const :
                filePath.endsWith('.css') ? 'css' as const : 'html' as const,
          lastModified: new Date()
        };
      });

      const scanRequest: ScanRequest = {
        files: scanFiles
      };

      const result = await ApiService.scanFiles(scanRequest);
      
      addScanResult(result);
      setCurrentScanResult(result);
      
      // Switch to issues tab to show results
      setActiveTab('issues');
      
      toast.success(`Scan completed! Found ${result.issues.length} issues.`);
      
    } catch (error) {
      console.error('Scan failed:', error);
      toast.error(error instanceof Error ? error.message : 'Scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleGenerateFixes = async () => {
    if (!currentScanResult || selectedIssues.length === 0) {
      toast.warning('Please select issues to fix');
      return;
    }

    if (selectedIssues.length > 50) {
      toast.error('Too many issues selected. Maximum 50 issues allowed.');
      return;
    }

    const selectedIssueObjects = currentScanResult.issues.filter(issue => 
      selectedIssues.includes(issue.id)
    );

    try {
      const result = await ApiService.generateFixes({
        issues: selectedIssueObjects, // Send full issue objects with all context
        issueIds: selectedIssueObjects.map(issue => issue.id), // Keep for backward compatibility
        options: {
          useAI: true,
          applyAutomatically: false,
          backupOriginal: true
        }
      });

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
      {/* Sidebar - Hidden when stats is active */}
      {(activeTab as any) !== 'stats' && (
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
                <h3 className="text-sm font-semibold text-gray-900 mb-4">AI Fix Suggestions</h3>
                
                {fixResults.length > 0 ? (
                  <div className="max-h-96 overflow-y-auto space-y-3 pr-2">
                    {fixResults.map((result, resultIndex) => (
                      <div key={resultIndex} className="space-y-2">
                        {result.applied.map((fix, fixIndex) => (
                          <div 
                            key={`${resultIndex}-${fixIndex}`}
                            className="p-3 bg-green-50 border border-green-200 rounded-lg cursor-pointer hover:bg-green-100 transition-colors"
                            onClick={() => {
                              setSelectedDiff({
                                issueId: fix.issueId || 'unknown',
                                original: fix.originalCode || '',
                                fixed: fix.fixedCode || ''
                              });
                              setShowDiffViewer(true);
                            }}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  {fix.explanation || 'Fix Applied'}
                                </h4>
                                <p className="text-xs text-gray-600">
                                  Issue ID: {fix.issueId}
                                </p>
                              </div>
                              <CheckCircle size={16} className="text-green-500 mt-0.5" />
                            </div>
                            {fix.confidence && (
                              <div className="mt-2 flex items-center">
                                <div className="text-xs text-gray-500 mr-2">Confidence:</div>
                                <div className={clsx(
                                  "text-xs px-2 py-1 rounded",
                                  fix.confidence >= 0.8 ? "bg-green-100 text-green-800" :
                                  fix.confidence >= 0.6 ? "bg-yellow-100 text-yellow-800" :
                                  "bg-red-100 text-red-800"
                                )}>
                                  {Math.round(fix.confidence * 100)}%
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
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
          </div>

          {/* Scan Button */}
          {selectedFiles.length > 0 && (
            <div className="p-3 border-t border-gray-200">
              <button
                onClick={handleScanFiles}
                disabled={isScanning}
                className={clsx(
                  "w-full flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium transition-colors",
                  isScanning
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                )}
              >
                {isScanning ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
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
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Navigation for Stats - Only show when stats is active */}
        {(activeTab as any) === 'stats' && (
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
        )}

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
        <div className="flex-1 overflow-hidden relative">
          {showDiffViewer && <DiffViewer />}
          
          {(activeTab as any) === 'stats' ? (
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