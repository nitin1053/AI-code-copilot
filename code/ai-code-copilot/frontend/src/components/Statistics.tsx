import React from 'react';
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
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  FileText, 
  Clock,
  Target,
  Zap,
  Shield,
  Eye,
  Smartphone
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppStore, useIssueStats } from '../store';
import { Issue } from '../types';

interface StatCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  color: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray';
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
}

const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  value, 
  subtext, 
  icon, 
  color, 
  trend, 
  trendValue 
}) => {
  const colorClasses = {
    red: 'bg-red-50 text-red-600 border-red-200',
    yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
    gray: 'bg-gray-50 text-gray-600 border-gray-200'
  };

  return (
    <div className={clsx(
      'p-6 rounded-lg border-2 transition-all hover:shadow-md',
      colorClasses[color]
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center mb-2">
            <span className="mr-2">{icon}</span>
            <h3 className="text-sm font-medium text-gray-700">{title}</h3>
          </div>
          <div className="text-2xl font-bold mb-1">{value}</div>
          {subtext && (
            <div className="text-xs text-gray-500">{subtext}</div>
          )}
        </div>
        {trend && trendValue && (
          <div className={clsx(
            'flex items-center text-xs font-medium',
            trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'
          )}>
            {trend === 'up' ? (
              <TrendingUp size={14} className="mr-1" />
            ) : trend === 'down' ? (
              <TrendingDown size={14} className="mr-1" />
            ) : null}
            {trendValue}
          </div>
        )}
      </div>
    </div>
  );
};

const Statistics: React.FC = () => {
  const { currentScanResult, fixResults } = useAppStore();
  const stats = useIssueStats();

  if (!currentScanResult) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-gray-500">
          <BarChart size={64} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg">No statistics available</p>
          <p className="text-sm">Run a scan to see detailed analytics</p>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const totalIssues = stats.total;
  const resolvedIssues = fixResults.reduce((sum, result) => sum + result.applied.length, 0);
  const resolutionRate = totalIssues > 0 ? (resolvedIssues / totalIssues) * 100 : 0;
  
  // Severity distribution data for charts
  const severityData = [
    { name: 'Critical', value: stats.critical, color: '#DC2626' },
    { name: 'High', value: stats.high, color: '#EA580C' },
    { name: 'Medium', value: stats.medium, color: '#D97706' },
    { name: 'Low', value: stats.low, color: '#65A30D' },
    { name: 'Info', value: stats.info, color: '#6B7280' }
  ].filter(item => item.value > 0);

  // Category distribution data
  const categoryData = Object.entries(stats.byCategory).map(([category, count]) => ({
    name: category.charAt(0).toUpperCase() + category.slice(1),
    value: count,
    percentage: totalIssues > 0 ? ((count / totalIssues) * 100).toFixed(1) : 0
  }));

  // File health scores (based on issues per file)
  const fileIssueMap = currentScanResult.issues.reduce((acc, issue) => {
    if (!acc[issue.file]) {
      acc[issue.file] = [];
    }
    acc[issue.file].push(issue);
    return acc;
  }, {} as Record<string, Issue[]>);

  const fileHealthData = Object.entries(fileIssueMap).map(([filePath, fileIssues]) => {
    const criticalIssues = fileIssues.filter(issue => issue.severity === 'critical').length;
    const highIssues = fileIssues.filter(issue => issue.severity === 'high').length;
    
    // Calculate health score (0-100)
    let healthScore = 100;
    healthScore -= criticalIssues * 20;
    healthScore -= highIssues * 10;
    healthScore -= (fileIssues.length - criticalIssues - highIssues) * 5;
    healthScore = Math.max(0, healthScore);

    return {
      name: filePath.split('/').pop() || filePath,
      fullPath: filePath,
      health: healthScore,
      issues: fileIssues.length,
      critical: criticalIssues,
      high: highIssues
    };
  }).sort((a, b) => a.health - b.health);

  // Resolution trend (mock data - in real app would track over time)
  const resolutionTrendData = [
    { scan: 'Scan 1', issues: totalIssues, resolved: 0 },
    { scan: 'Current', issues: totalIssues, resolved: resolvedIssues }
  ];

  return (
    <div className="p-6 space-y-6 overflow-auto">
      {/* Overview Stats */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Statistics</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Issues"
            value={totalIssues}
            subtext={`Across ${currentScanResult.summary.totalFiles} files`}
            icon={<AlertTriangle size={20} />}
            color="red"
          />
          
          <StatCard
            title="Resolution Rate"
            value={`${resolutionRate.toFixed(1)}%`}
            subtext={`${resolvedIssues} of ${totalIssues} fixed`}
            icon={<Target size={20} />}
            color={resolutionRate > 75 ? 'green' : resolutionRate > 50 ? 'yellow' : 'red'}
            trend={resolutionRate > 50 ? 'up' : 'down'}
            trendValue={`${resolvedIssues} fixes`}
          />
          
          <StatCard
            title="Critical Issues"
            value={stats.critical}
            subtext="Requiring immediate attention"
            icon={<Shield size={20} />}
            color="red"
          />
          
          <StatCard
            title="AI Fixes Generated"
            value={fixResults.reduce((sum, result) => sum + result.applied.filter(fix => fix.aiGenerated).length, 0)}
            subtext="Powered by Groq AI"
            icon={<Zap size={20} />}
            color="purple"
          />
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Distribution */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue Severity Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value, percent }: any) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Issues by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  fontSize={12}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value: any, name: any) => [value, 'Issues']}
                  labelFormatter={(label: any) => `Category: ${label}`}
                />
                <Bar dataKey="value" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* File Health Scores */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">File Health Scores</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fileHealthData.slice(0, 10)} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis 
                dataKey="name" 
                type="category" 
                width={120}
                fontSize={12}
              />
              <Tooltip 
                formatter={(value: any) => [`${value}%`, 'Health Score']}
                labelFormatter={(label: any) => `File: ${label}`}
              />
              <Bar 
                dataKey="health" 
                fill={(entry: any) => 
                  entry?.health > 80 ? '#10B981' : 
                  entry?.health > 60 ? '#F59E0B' : '#EF4444'
                }
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          Health scores based on issue severity and count. Lower scores indicate files needing more attention.
        </p>
      </div>

      {/* Resolution Progress */}
      {fixResults.length > 0 && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Resolution Progress</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resolutionTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="scan" />
                <YAxis />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="issues" 
                  stackId="1"
                  stroke="#EF4444" 
                  fill="#FEE2E2" 
                  name="Total Issues"
                />
                <Area 
                  type="monotone" 
                  dataKey="resolved" 
                  stackId="2"
                  stroke="#10B981" 
                  fill="#D1FAE5" 
                  name="Resolved Issues"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Accessibility Metrics */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center mb-4">
            <Eye size={20} className="text-blue-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Accessibility</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">WCAG AA Issues</span>
              <span className="font-medium">{stats.byCategory.accessibility || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Color Contrast</span>
              <span className="font-medium text-red-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('contrast')
                ).length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Missing Alt Text</span>
              <span className="font-medium text-orange-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('alt')
                ).length}
              </span>
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center mb-4">
            <Zap size={20} className="text-green-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Performance</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Performance Issues</span>
              <span className="font-medium">{stats.byCategory.performance || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Large Images</span>
              <span className="font-medium text-yellow-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('image')
                ).length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">CSS Optimization</span>
              <span className="font-medium text-blue-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('css')
                ).length}
              </span>
            </div>
          </div>
        </div>

        {/* Security Metrics */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center mb-4">
            <Shield size={20} className="text-red-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Security</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Security Issues</span>
              <span className="font-medium">{stats.byCategory.security || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">XSS Risks</span>
              <span className="font-medium text-red-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('xss') ||
                  issue.description.toLowerCase().includes('script')
                ).length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Content Security</span>
              <span className="font-medium text-orange-600">
                {currentScanResult.issues.filter(issue => 
                  issue.description.toLowerCase().includes('content')
                ).length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Issues List */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Critical Issues</h3>
        <div className="space-y-3">
          {currentScanResult.issues
            .filter(issue => issue.severity === 'critical' || issue.severity === 'high')
            .slice(0, 5)
            .map((issue, index) => (
              <div key={`${issue.file}-${issue.id}`} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className={clsx(
                  'w-2 h-2 rounded-full mt-2',
                  issue.severity === 'critical' ? 'bg-red-500' : 'bg-orange-500'
                )}>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{issue.description}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {issue.file.split('/').pop()} • Line {issue.line} • {issue.category}
                  </p>
                </div>
                <span className={clsx(
                  'px-2 py-1 text-xs font-medium rounded-full',
                  issue.severity === 'critical' 
                    ? 'bg-red-100 text-red-800'
                    : 'bg-orange-100 text-orange-800'
                )}>
                  {issue.severity}
                </span>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
};

export default Statistics;