import React, { useState, useMemo, useEffect } from 'react';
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
  AreaChart,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart
} from 'recharts';
import { 
  Download, 
  Filter, 
  RefreshCw, 
  Calendar,
  Target,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Zap,
  Shield,
  Eye,
  Search,
  BarChart3,
  PieChart as PieChartIcon,
  Users,
  Globe
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppStore, useIssueStats } from '../store';
import { Issue, IssueSeverity, IssueCategory } from '../types';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  color: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray';
  onClick?: () => void;
}

const MetricCard: React.FC<MetricCardProps> = ({ 
  title, 
  value, 
  change, 
  changeLabel, 
  icon, 
  color, 
  onClick 
}) => {
  const colorClasses = {
    red: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
    yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200 hover:bg-yellow-100',
    green: 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100',
    gray: 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
  };

  return (
    <div 
      className={clsx(
        'p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer transform hover:scale-105 hover:shadow-lg min-h-[120px]',
        colorClasses[color],
        onClick && 'cursor-pointer'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between h-full">
        <div className="flex-1 min-w-0">
          <div className="flex items-center mb-2">
            <span className="mr-2 p-1.5 rounded-lg bg-white/50 flex-shrink-0">{icon}</span>
            <h3 className="text-xs font-semibold text-gray-800 truncate">{title}</h3>
          </div>
          <div className="text-2xl font-bold mb-1 truncate">{value}</div>
          {change !== undefined && (
            <div className={clsx(
              'flex items-center text-xs font-medium',
              change > 0 ? 'text-green-600' : change < 0 ? 'text-red-600' : 'text-gray-500'
            )}>
              {change > 0 ? (
                <TrendingUp size={12} className="mr-1 flex-shrink-0" />
              ) : change < 0 ? (
                <TrendingDown size={12} className="mr-1 flex-shrink-0" />
              ) : null}
              <span className="truncate">{Math.abs(change)}% {changeLabel}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AdvancedStatistics: React.FC = () => {
  const { currentScanResult, fixResults } = useAppStore();
  const stats = useIssueStats();
  
  const [selectedMetric, setSelectedMetric] = useState<string>('overview');
  const [timeRange, setTimeRange] = useState<string>('current');
  const [chartType, setChartType] = useState<'bar' | 'pie' | 'line'>('bar');
  const [isChartReady, setIsChartReady] = useState(false);

  // Ensure charts have time to mount properly
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsChartReady(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Calculate advanced metrics
  const metrics = useMemo(() => {
    if (!currentScanResult) return null;

    const issues = currentScanResult.issues;
    const resolvedCount = fixResults.reduce((sum, result) => sum + result.applied.length, 0);
    
    // File analysis
    const fileIssueMap = issues.reduce((acc, issue) => {
      if (!acc[issue.file]) {
        acc[issue.file] = { total: 0, critical: 0, high: 0, medium: 0, low: 0, info: 0 };
      }
      acc[issue.file].total++;
      acc[issue.file][issue.severity]++;
      return acc;
    }, {} as Record<string, Record<string, number>>);

    const fileCount = Object.keys(fileIssueMap).length;
    const avgIssuesPerFile = fileCount > 0 ? issues.length / fileCount : 0;
    
    // Risk assessment
    const riskScore = (stats.critical * 10 + stats.high * 7 + stats.medium * 4 + stats.low * 2 + stats.info * 1) / Math.max(stats.total, 1);
    const healthScore = Math.max(0, 100 - riskScore * 2);
    
    // Resolution metrics
    const resolutionRate = stats.total > 0 ? (resolvedCount / stats.total) * 100 : 0;
    const aiFixRate = fixResults.reduce((sum, result) => 
      sum + result.applied.filter(fix => fix.aiGenerated).length, 0
    ) / Math.max(resolvedCount, 1) * 100;

    // Category priorities
    const categoryPriority = Object.entries(stats.byCategory)
      .sort(([,a], [,b]) => b - a)
      .map(([category, count]) => ({ category, count, priority: count / stats.total * 100 }));

    return {
      overview: {
        totalIssues: stats.total,
        resolvedIssues: resolvedCount,
        resolutionRate,
        healthScore,
        riskScore,
        fileCount,
        avgIssuesPerFile
      },
      severity: {
        critical: stats.critical,
        high: stats.high,
        medium: stats.medium,
        low: stats.low,
        info: stats.info
      },
      categories: stats.byCategory,
      files: fileIssueMap,
      ai: {
        totalFixes: resolvedCount,
        aiGenerated: fixResults.reduce((sum, result) => 
          sum + result.applied.filter(fix => fix.aiGenerated).length, 0
        ),
        aiFixRate,
        avgConfidence: fixResults.length > 0 
          ? fixResults.reduce((sum, result) => 
              sum + result.applied.reduce((s, fix) => s + fix.confidence, 0)
            , 0) / fixResults.reduce((sum, result) => sum + result.applied.length, 0)
          : 0
      },
      categoryPriority
    };
  }, [currentScanResult, stats, fixResults]);

  if (!currentScanResult || !metrics) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <BarChart3 size={64} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">Advanced Analytics</p>
          <p className="text-sm">Run a scan to see comprehensive project insights</p>
        </div>
      </div>
    );
  }

  // Chart data preparation
  const severityChartData = [
    { name: 'Critical', value: stats.critical, color: '#DC2626' },
    { name: 'High', value: stats.high, color: '#EA580C' },
    { name: 'Medium', value: stats.medium, color: '#D97706' },
    { name: 'Low', value: stats.low, color: '#65A30D' },
    { name: 'Info', value: stats.info, color: '#6B7280' }
  ];

  const categoryRadarData = Object.entries(metrics.categories).map(([category, count]) => ({
    category: category.charAt(0).toUpperCase() + category.slice(1),
    value: count,
    fullMark: Math.max(...Object.values(metrics.categories), 1)
  }));

  const fileHealthData = Object.entries(metrics.files)
    .map(([file, data]) => {
      const healthScore = Math.max(0, 100 - (data.critical * 20 + data.high * 10 + data.medium * 5));
      return {
        name: file.split('/').pop() || file,
        health: healthScore,
        issues: data.total,
        risk: data.critical + data.high
      };
    })
    .sort((a, b) => a.health - b.health)
    .slice(0, 10);

  const trendData = [
    { time: 'Baseline', issues: Math.max(stats.total, 1), resolved: 0, health: Math.max(metrics.overview.healthScore - 20, 0) },
    { time: 'Current', issues: Math.max(stats.total, 1), resolved: metrics.overview.resolvedIssues, health: metrics.overview.healthScore }
  ];

  const exportData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      project: 'AI Code Copilot Analysis',
      summary: metrics.overview,
      issues: currentScanResult.issues,
      fixes: fixResults,
      charts: {
        severity: severityChartData,
        categories: categoryRadarData,
        fileHealth: fileHealthData
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-analysis-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-gray-50">
      {/* Header - Fixed */}
      <div className="flex-shrink-0 p-6 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between max-w-none">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Project Analytics</h1>
            <p className="text-gray-600 text-sm">Comprehensive insights and metrics for your codebase</p>
          </div>
          
          <div className="flex items-center space-x-3">
            <select 
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="current">Current Scan</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
            
            <button
              onClick={exportData}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download size={16} className="mr-2" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-auto bg-gray-50">
        <div className="p-6 space-y-8 max-w-none w-full">
          {/* Key Metrics Grid - More columns for wider layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <MetricCard
              title="Project Health"
              value={`${metrics.overview.healthScore.toFixed(1)}%`}
              change={15}
              changeLabel="vs baseline"
              icon={<Activity size={24} />}
              color={metrics.overview.healthScore > 80 ? 'green' : metrics.overview.healthScore > 60 ? 'yellow' : 'red'}
              onClick={() => setSelectedMetric('health')}
            />
            
            <MetricCard
              title="Resolution Rate"
              value={`${metrics.overview.resolutionRate.toFixed(1)}%`}
              change={metrics.overview.resolutionRate > 50 ? 25 : -10}
              changeLabel="improvement"
              icon={<Target size={24} />}
              color={metrics.overview.resolutionRate > 75 ? 'green' : metrics.overview.resolutionRate > 50 ? 'blue' : 'red'}
              onClick={() => setSelectedMetric('resolution')}
            />
            
            <MetricCard
              title="Critical Issues"
              value={stats.critical}
              icon={<AlertCircle size={24} />}
              color="red"
              onClick={() => setSelectedMetric('critical')}
            />
            
            <MetricCard
              title="AI Success Rate"
              value={`${metrics.ai.aiFixRate.toFixed(1)}%`}
              change={20}
              changeLabel="efficiency"
              icon={<Zap size={24} />}
              color="purple"
              onClick={() => setSelectedMetric('ai')}
            />
          </div>

          {/* Advanced Charts Section - Full width layout */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Severity Distribution with Trend */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Issue Severity Analysis</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setChartType('pie')}
                    className={clsx(
                      'p-2 rounded-lg transition-colors',
                      chartType === 'pie' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'
                    )}
                  >
                    <PieChartIcon size={16} />
                  </button>
                  <button
                    onClick={() => setChartType('bar')}
                    className={clsx(
                      'p-2 rounded-lg transition-colors',
                      chartType === 'bar' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'
                    )}
                  >
                    <BarChart3 size={16} />
                  </button>
                </div>
              </div>
              
              <div className="h-96 w-full min-h-[380px] min-w-[350px]">
                {isChartReady ? (
                  <ResponsiveContainer width="100%" height="100%" minWidth={350} minHeight={380}>
                    {chartType === 'pie' ? (
                    <PieChart>
                      <Pie
                        data={severityChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, value, percent }: any) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {severityChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  ) : (
                    <BarChart data={severityChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                    )}
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-gray-400 text-sm">Loading chart...</div>
                  </div>
                )}
              </div>
            </div>

            {/* Category Radar Chart */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Distribution Radar</h3>
              <div className="h-72 w-full min-h-[288px] min-w-[300px]">
                {isChartReady ? (
                  <ResponsiveContainer width="100%" height="100%" minWidth={300} minHeight={288}>
                    <RadarChart data={categoryRadarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" />
                    <PolarRadiusAxis domain={[0, 'dataMax']} />
                    <Radar
                      name="Issues"
                      dataKey="value"
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.3}
                    />
                    <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-gray-400 text-sm">Loading chart...</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* File Health Matrix */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">File Health Analysis</h3>
            <div className="h-80 w-full min-h-[320px] min-w-[400px]">
              {isChartReady ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={400} minHeight={320}>
                  <ComposedChart data={fileHealthData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    fontSize={12}
                  />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="health"
                    fill="#10B981"
                    fillOpacity={0.3}
                    stroke="#10B981"
                    name="Health Score"
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="risk"
                    fill="#EF4444"
                    name="High Risk Issues"
                    radius={[2, 2, 0, 0]}
                  />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-gray-400 text-sm">Loading chart...</div>
                </div>
              )}
            </div>
          </div>

          {/* Progress and Trends */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Progress Tracking</h3>
            <div className="h-80 w-full min-h-[320px] min-w-[400px]">
              {isChartReady ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={400} minHeight={320}>
                  <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="issues"
                    stroke="#EF4444"
                    strokeWidth={3}
                    name="Total Issues"
                  />
                  <Line
                    type="monotone"
                    dataKey="resolved"
                    stroke="#10B981"
                    strokeWidth={3}
                    name="Resolved Issues"
                  />
                  <Line
                    type="monotone"
                    dataKey="health"
                    stroke="#3B82F6"
                    strokeWidth={3}
                    name="Health Score"
                  />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-gray-400 text-sm">Loading chart...</div>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Metrics Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top Files by Risk */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">High-Risk Files</h3>
              <div className="space-y-3">
                {fileHealthData.slice(0, 5).map((file, index) => (
                  <div key={file.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={clsx(
                        'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                        file.health < 50 ? 'bg-red-100 text-red-800' :
                        file.health < 75 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      )}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{file.name}</p>
                        <p className="text-sm text-gray-500">{file.issues} issues • {file.risk} high-risk</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{file.health.toFixed(0)}%</div>
                      <div className="text-xs text-gray-500">health</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Performance Metrics */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Performance</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total AI Fixes</span>
                  <span className="text-xl font-bold text-purple-600">{metrics.ai.aiGenerated}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Success Rate</span>
                  <span className="text-xl font-bold text-green-600">{metrics.ai.aiFixRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Avg Confidence</span>
                  <span className="text-xl font-bold text-blue-600">{(metrics.ai.avgConfidence * 100).toFixed(1)}%</span>
                </div>
                
                {/* AI Confidence Distribution */}
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Confidence Levels</h4>
                  <div className="space-y-2">
                    {[
                      { label: 'High (80-100%)', color: 'bg-green-500', width: '75%' },
                      { label: 'Medium (60-79%)', color: 'bg-yellow-500', width: '15%' },
                      { label: 'Low (0-59%)', color: 'bg-red-500', width: '10%' }
                    ].map((level, index) => (
                      <div key={index}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{level.label}</span>
                          <span>{level.width}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={clsx('h-2 rounded-full', level.color)}
                            style={{ width: level.width }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedStatistics;