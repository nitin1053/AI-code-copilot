import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Shield,
  Eye,
  Zap,
  Layers,
  Palette,
  ChevronDown,
  ChevronUp,
  Filter,
  Search,
  X,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { clsx } from 'clsx';
import { Issue, IssueCategory, IssueSeverity } from '../types';
import { useAppStore, useIssueStats } from '../store';

interface IssuesTableProps {
  className?: string;
}

// Icon mapping for categories
const categoryIcons = {
  accessibility: Shield,
  seo: Eye,
  security: AlertTriangle,
  performance: Zap,
  structural: Layers,
  style: Palette,
} as const;

// Color mapping for severities
const severityColors: Record<IssueSeverity, string> = {
  critical: 'text-red-600 bg-red-50 border-red-200',
  high: 'text-orange-600 bg-orange-50 border-orange-200',
  medium: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  low: 'text-blue-600 bg-blue-50 border-blue-200',
  info: 'text-gray-600 bg-gray-50 border-gray-200',
};

// Sort direction type
type SortDirection = 'asc' | 'desc';
type SortField = 'file' | 'severity' | 'category' | 'line' | 'type';

interface SortState {
  field: SortField;
  direction: SortDirection;
}

const IssuesTable: React.FC<IssuesTableProps> = ({ className }) => {
  const {
    filteredIssues,
    selectedIssues,
    toggleIssueSelection,
    setSelectedIssues,
    issueFilters,
    setIssueFilters,
    setSelectedDiff,
    setShowDiffViewer,
    currentScanResult
  } = useAppStore();

  const stats = useIssueStats();
  
  const [sortState, setSortState] = useState<SortState>({
    field: 'severity',
    direction: 'desc'
  });
  
  const [showFilters, setShowFilters] = useState(false);

  // Sort issues based on current sort state
  const sortedIssues = useMemo(() => {
    const sorted = [...filteredIssues];
    
    sorted.sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;
      
      switch (sortState.field) {
        case 'file':
          aValue = a.file;
          bValue = b.file;
          break;
        case 'severity':
          // Define severity order for sorting
          const severityOrder: Record<IssueSeverity, number> = {
            critical: 5,
            high: 4,
            medium: 3,
            low: 2,
            info: 1
          };
          aValue = severityOrder[a.severity];
          bValue = severityOrder[b.severity];
          break;
        case 'category':
          aValue = a.category;
          bValue = b.category;
          break;
        case 'line':
          aValue = a.line;
          bValue = b.line;
          break;
        case 'type':
          aValue = a.type;
          bValue = b.type;
          break;
        default:
          aValue = a.file;
          bValue = b.file;
      }
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return sortState.direction === 'asc' ? comparison : -comparison;
      } else {
        const comparison = (aValue as number) - (bValue as number);
        return sortState.direction === 'asc' ? comparison : -comparison;
      }
    });
    
    return sorted;
  }, [filteredIssues, sortState]);

  const handleSort = (field: SortField) => {
    setSortState(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelectAll = () => {
    if (selectedIssues.length === sortedIssues.length) {
      setSelectedIssues([]);
    } else {
      setSelectedIssues(sortedIssues.map(issue => issue.id));
    }
  };

  const handleFilterChange = (type: 'categories' | 'severities', value: string) => {
    const currentValues = issueFilters[type] as string[];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    setIssueFilters({ [type]: newValues });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIssueFilters({ searchTerm: e.target.value });
  };

  const clearFilters = () => {
    setIssueFilters({
      categories: [],
      severities: [],
      searchTerm: ''
    });
  };

  const handleIssueClick = (issue: Issue) => {
    if (issue.suggestion) {
      setSelectedDiff({
        issueId: issue.id,
        original: issue.context?.current || '',
        fixed: issue.suggestion.fix || ''
      });
      setShowDiffViewer(true);
    }
  };

  const SortButton: React.FC<{ field: SortField; children: React.ReactNode }> = ({ field, children }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center space-x-1 hover:text-gray-900 transition-colors"
    >
      <span>{children}</span>
      {sortState.field === field && (
        sortState.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
      )}
    </button>
  );

  const allCategories: IssueCategory[] = ['accessibility', 'seo', 'security', 'performance', 'structural', 'style'];
  const allSeverities: IssueSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];

  if (!currentScanResult) {
    return (
      <div className={clsx("flex items-center justify-center h-full bg-white", className)}>
        <div className="text-center text-gray-500">
          <AlertCircle size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium mb-2">No scan results</p>
          <p className="text-sm">Select files and run a scan to see issues</p>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx("flex flex-col h-full bg-white", className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Issues Found</h3>
            <p className="text-sm text-gray-600">
              {stats.total} issues across {currentScanResult.files.length} files
            </p>
          </div>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              "flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              showFilters ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            <Filter size={16} />
            <span>Filters</span>
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-6 gap-4 text-center text-xs">
          {Object.entries(stats.byCategory).map(([category, count]) => {
            const Icon = categoryIcons[category as IssueCategory];
            return (
              <div key={category} className="flex flex-col items-center">
                <Icon size={16} className="text-gray-600 mb-1" />
                <span className="font-medium">{count}</span>
                <span className="text-gray-500 capitalize">{category}</span>
              </div>
            );
          })}
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
            {/* Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search issues..."
                value={issueFilters.searchTerm}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Category Filters */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Categories</label>
              <div className="flex flex-wrap gap-2">
                {allCategories.map(category => {
                  const Icon = categoryIcons[category];
                  const isSelected = issueFilters.categories.includes(category);
                  return (
                    <button
                      key={category}
                      onClick={() => handleFilterChange('categories', category)}
                      className={clsx(
                        "flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors",
                        isSelected
                          ? "bg-blue-100 text-blue-700 border border-blue-200"
                          : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      <Icon size={12} />
                      <span className="capitalize">{category}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Severity Filters */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Severities</label>
              <div className="flex flex-wrap gap-2">
                {allSeverities.map(severity => {
                  const isSelected = issueFilters.severities.includes(severity);
                  return (
                    <button
                      key={severity}
                      onClick={() => handleFilterChange('severities', severity)}
                      className={clsx(
                        "px-2 py-1 rounded text-xs font-medium transition-colors border",
                        isSelected
                          ? severityColors[severity]
                          : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      <span className="capitalize">{severity}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clear Filters */}
            {(issueFilters.categories.length > 0 || issueFilters.severities.length > 0 || issueFilters.searchTerm) && (
              <button
                onClick={clearFilters}
                className="flex items-center space-x-1 text-xs text-gray-500 hover:text-gray-700"
              >
                <X size={12} />
                <span>Clear all filters</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {sortedIssues.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <Filter size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No issues match your filters</p>
              <p className="text-sm">Try adjusting your search criteria</p>
            </div>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIssues.length === sortedIssues.length && sortedIssues.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <SortButton field="severity">Severity</SortButton>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <SortButton field="category">Category</SortButton>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <SortButton field="file">File</SortButton>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <SortButton field="line">Line</SortButton>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <SortButton field="type">Type</SortButton>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Message
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedIssues.map((issue) => {
                const Icon = categoryIcons[issue.category];
                const isSelected = selectedIssues.includes(issue.id);
                
                return (
                  <tr
                    key={issue.id}
                    className={clsx(
                      "hover:bg-gray-50 transition-colors",
                      isSelected && "bg-blue-50"
                    )}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleIssueSelection(issue.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        "inline-flex px-2 py-1 text-xs font-medium rounded-full border",
                        severityColors[issue.severity]
                      )}>
                        {issue.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <Icon size={16} className="text-gray-600" />
                        <span className="text-sm text-gray-900 capitalize">
                          {issue.category}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-900 font-mono">
                        {issue.file ? issue.file.split('/').pop() : 'Unknown file'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600">
                        {issue.line}:{issue.column}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-900">
                        {issue.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-md">
                        <p className="text-sm text-gray-900 line-clamp-2">
                          {issue.message}
                        </p>
                        {issue.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                            {issue.description}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        {issue.suggestion && (
                          <button
                            onClick={() => handleIssueClick(issue)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                            title="View fix suggestion"
                          >
                            <ExternalLink size={14} />
                          </button>
                        )}
                        {issue.suggestion && (
                          <CheckCircle2 size={14} className="text-green-500" />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default IssuesTable;