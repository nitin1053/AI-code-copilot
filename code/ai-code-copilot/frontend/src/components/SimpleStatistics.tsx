import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  FileText, 
  Zap,
  Shield,
  Eye,
  BarChart3
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppStore, useIssueStats } from '../store';

const SimpleStatistics: React.FC = () => {
  const { currentScanResult, fixResults } = useAppStore();
  const stats = useIssueStats();

  if (!currentScanResult) {
    return (
      <div className="p-4 text-center text-gray-500">
        <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
        <p className="text-sm">No scan results yet</p>
        <p className="text-xs">Run a scan to see statistics</p>
      </div>
    );
  }

  // Safety check for health score calculation
  const resolvedCount = fixResults.reduce((sum, result) => sum + result.applied.length, 0);
  const resolutionRate = stats.total > 0 ? (resolvedCount / stats.total) * 100 : 0;
  const healthScore = stats.total > 0 
    ? Math.max(0, 100 - ((stats.critical * 20 + stats.high * 10 + stats.medium * 5) / stats.total))
    : 100;

  // Chart data with safety checks
  const severityData = [
    { name: 'Critical', value: stats.critical || 0, color: '#DC2626' },
    { name: 'High', value: stats.high || 0, color: '#EA580C' },
    { name: 'Medium', value: stats.medium || 0, color: '#D97706' },
    { name: 'Low', value: stats.low || 0, color: '#65A30D' },
    { name: 'Info', value: stats.info || 0, color: '#6B7280' }
  ].filter(item => item.value > 0);

  const categoryData = Object.entries(stats.byCategory || {})
    .filter(([_, count]) => count > 0)
    .map(([category, count]) => ({
      name: category.charAt(0).toUpperCase() + category.slice(1),
      value: count
    }));

  return (
    <div className="p-6 space-y-6 h-full overflow-auto bg-gray-50">
      {/* Quick Stats */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Overview</h3>
        
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center mb-2">
              <FileText size={16} className="text-blue-600 mr-2" />
              <span className="text-sm font-medium text-blue-800">Health Score</span>
            </div>
            <div className="text-xl font-bold text-blue-600">{healthScore.toFixed(1)}%</div>
          </div>
          
          <div className="p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center mb-2">
              <CheckCircle size={16} className="text-green-600 mr-2" />
              <span className="text-sm font-medium text-green-800">Resolved</span>
            </div>
            <div className="text-xl font-bold text-green-600">{resolutionRate.toFixed(1)}%</div>
          </div>
          
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-center mb-2">
              <AlertTriangle size={16} className="text-red-600 mr-2" />
              <span className="text-sm font-medium text-red-800">Critical</span>
            </div>
            <div className="text-xl font-bold text-red-600">{stats.critical}</div>
          </div>
          
          <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
            <div className="flex items-center mb-2">
              <Zap size={16} className="text-purple-600 mr-2" />
              <span className="text-sm font-medium text-purple-800">AI Fixes</span>
            </div>
            <div className="text-xl font-bold text-purple-600">
              {fixResults.reduce((sum, result) => 
                sum + result.applied.filter(fix => fix.aiGenerated).length, 0
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Severity Distribution */}
      {severityData.length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-gray-900 mb-3">Severity Distribution</h4>
          <div className="h-48 w-full" style={{ minHeight: '192px', minWidth: '250px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                  label={false}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            {severityData.map((item, index) => (
              <div key={index} className="flex items-center text-xs">
                <div 
                  className="w-3 h-3 rounded-full mr-2" 
                  style={{ backgroundColor: item.color }}
                ></div>
                <span>{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {categoryData.length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-gray-900 mb-3">Issues by Category</h4>
          <div className="h-32 w-full" style={{ minHeight: '128px', minWidth: '250px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  fontSize={10}
                  angle={-45}
                  textAnchor="end"
                  height={40}
                />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="value" fill="#3B82F6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* File Summary */}
      <div>
        <h4 className="text-md font-semibold text-gray-900 mb-3">File Analysis</h4>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Total Files</span>
            <span className="font-medium">{currentScanResult.summary?.totalFiles || 0}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Total Issues</span>
            <span className="font-medium">{stats.total || 0}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Avg Issues/File</span>
            <span className="font-medium">
              {(currentScanResult.summary?.totalFiles || 0) > 0 
                ? ((stats.total || 0) / (currentScanResult.summary?.totalFiles || 1)).toFixed(1) 
                : '0'}
            </span>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div>
        <h4 className="text-md font-semibold text-gray-900 mb-3">Performance</h4>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Scan Time</span>
            <span className="font-medium">{currentScanResult.performance?.scanTime || 0}ms</span>
          </div>
          {currentScanResult.performance?.aiProcessingTime && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">AI Processing</span>
              <span className="font-medium">{currentScanResult.performance.aiProcessingTime}ms</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Cache Hits</span>
            <span className="font-medium">{currentScanResult.performance?.cacheHits || 0}</span>
          </div>
        </div>
      </div>

      {/* Top Critical Issues */}
      {currentScanResult.issues && currentScanResult.issues.filter(issue => issue.severity === 'critical').length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-gray-900 mb-3">Critical Issues</h4>
          <div className="space-y-2">
            {currentScanResult.issues
              .filter(issue => issue.severity === 'critical')
              .slice(0, 3)
              .map((issue, index) => (
                <div key={issue.id} className="p-2 bg-red-50 rounded border border-red-200">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-red-800 truncate">
                        {issue.message}
                      </p>
                      <p className="text-xs text-red-600 mt-1">
                        {issue.file?.split('/').pop() || 'Unknown file'} • Line {issue.line || 0}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleStatistics;