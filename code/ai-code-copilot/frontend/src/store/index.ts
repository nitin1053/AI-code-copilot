import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { 
  AppState, 
  ScanResult, 
  Issue, 
  FixResult, 
  FileNode, 
  IssueCategory, 
  IssueSeverity 
} from '../types';

interface AppActions {
  // File management
  setSelectedFiles: (files: string[]) => void;
  setFileTree: (tree: FileNode[]) => void;
  setCurrentFile: (file: string | undefined) => void;
  toggleFileSelection: (file: string) => void;
  
  // Scanning
  setScanResults: (results: ScanResult[]) => void;
  setCurrentScanResult: (result: ScanResult | undefined) => void;
  setIsScanning: (scanning: boolean) => void;
  addScanResult: (result: ScanResult) => void;
  
  // Issues
  setSelectedIssues: (issues: string[]) => void;
  setFilteredIssues: (issues: Issue[]) => void;
  toggleIssueSelection: (issueId: string) => void;
  setIssueFilters: (filters: Partial<AppState['issueFilters']>) => void;
  clearIssueFilters: () => void;
  
  // Fixing
  setFixResults: (results: FixResult[]) => void;
  setIsFixing: (fixing: boolean) => void;
  addFixResult: (result: FixResult) => void;
  
  // UI State
  setSidebarCollapsed: (collapsed: boolean) => void;
  setActiveTab: (tab: 'files' | 'issues' | 'fixes' | 'stats') => void;
  setShowDiffViewer: (show: boolean) => void;
  setSelectedDiff: (diff: AppState['selectedDiff']) => void;
  
  // Utility actions
  reset: () => void;
  filterIssues: () => void;
}

const initialState: AppState = {
  // File management
  selectedFiles: [],
  fileTree: [],
  currentFile: undefined,
  
  // Scanning
  scanResults: [],
  currentScanResult: undefined,
  isScanning: false,
  
  // Issues
  selectedIssues: [],
  filteredIssues: [],
  issueFilters: {
    categories: [],
    severities: [],
    searchTerm: '',
  },
  
  // Fixing
  fixResults: [],
  isFixing: false,
  
  // UI State
  sidebarCollapsed: false,
  activeTab: 'files',
  showDiffViewer: false,
  selectedDiff: undefined,
};

export const useAppStore = create<AppState & AppActions>()(
  devtools(
    (set, get) => ({
      ...initialState,
      
      // File management
      setSelectedFiles: (files) => set({ selectedFiles: files }),
      
      setFileTree: (tree) => set({ fileTree: tree }),
      
      setCurrentFile: (file) => set({ currentFile: file }),
      
      toggleFileSelection: (file) => set((state) => {
        const isSelected = state.selectedFiles.includes(file);
        const selectedFiles = isSelected
          ? state.selectedFiles.filter(f => f !== file)
          : [...state.selectedFiles, file];
        return { selectedFiles };
      }),
      
      // Scanning
      setScanResults: (results) => set({ scanResults: results }),
      
      setCurrentScanResult: (result) => {
        set({ currentScanResult: result });
        // Auto-filter issues when scan result changes
        if (result) {
          get().filterIssues();
        }
      },
      
      setIsScanning: (scanning) => set({ isScanning: scanning }),
      
      addScanResult: (result) => set((state) => ({
        scanResults: [result, ...state.scanResults.slice(0, 9)], // Keep only 10 recent results
        currentScanResult: result,
      })),
      
      // Issues
      setSelectedIssues: (issues) => set({ selectedIssues: issues }),
      
      setFilteredIssues: (issues) => set({ filteredIssues: issues }),
      
      toggleIssueSelection: (issueId) => set((state) => {
        const isSelected = state.selectedIssues.includes(issueId);
        const selectedIssues = isSelected
          ? state.selectedIssues.filter(id => id !== issueId)
          : [...state.selectedIssues, issueId];
        return { selectedIssues };
      }),
      
      setIssueFilters: (filters) => set((state) => {
        const newFilters = { ...state.issueFilters, ...filters };
        return { issueFilters: newFilters };
      }),
      
      clearIssueFilters: () => set({
        issueFilters: {
          categories: [],
          severities: [],
          searchTerm: '',
        }
      }),
      
      // Fixing
      setFixResults: (results) => set({ fixResults: results }),
      
      setIsFixing: (fixing) => set({ isFixing: fixing }),
      
      addFixResult: (result) => set((state) => ({
        fixResults: [result, ...state.fixResults.slice(0, 9)], // Keep only 10 recent results
      })),
      
      // UI State
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      
      setActiveTab: (tab) => set({ activeTab: tab }),
      
      setShowDiffViewer: (show) => set({ showDiffViewer: show }),
      
      setSelectedDiff: (diff) => set({ selectedDiff: diff }),
      
      // Utility actions
      reset: () => set(initialState),
      
      filterIssues: () => {
        const state = get();
        const { currentScanResult, issueFilters } = state;
        
        if (!currentScanResult) {
          set({ filteredIssues: [] });
          return;
        }
        
        let filtered = currentScanResult.issues;
        
        // Filter by categories
        if (issueFilters.categories.length > 0) {
          filtered = filtered.filter(issue => 
            issueFilters.categories.includes(issue.category)
          );
        }
        
        // Filter by severities
        if (issueFilters.severities.length > 0) {
          filtered = filtered.filter(issue => 
            issueFilters.severities.includes(issue.severity)
          );
        }
        
        // Filter by search term
        if (issueFilters.searchTerm.trim()) {
          const searchTerm = issueFilters.searchTerm.toLowerCase();
          filtered = filtered.filter(issue =>
            issue.message.toLowerCase().includes(searchTerm) ||
            issue.description.toLowerCase().includes(searchTerm) ||
            issue.file.toLowerCase().includes(searchTerm) ||
            issue.type.toLowerCase().includes(searchTerm)
          );
        }
        
        set({ filteredIssues: filtered });
      },
    }),
    {
      name: 'ai-code-copilot-store',
      // Only store certain parts of the state in localStorage
      partialize: (state: AppState) => ({
        issueFilters: state.issueFilters,
        sidebarCollapsed: state.sidebarCollapsed,
        activeTab: state.activeTab,
      }),
    }
  )
);

// Selectors for computed values
export const useIssueStats = () => {
  return useAppStore((state) => {
    const issues = state.filteredIssues;
    const stats = {
      total: issues.length,
      critical: issues.filter(i => i.severity === 'critical').length,
      high: issues.filter(i => i.severity === 'high').length,
      medium: issues.filter(i => i.severity === 'medium').length,
      low: issues.filter(i => i.severity === 'low').length,
      info: issues.filter(i => i.severity === 'info').length,
      byCategory: {} as Record<IssueCategory, number>,
    };
    
    // Count by category
    const categories: IssueCategory[] = ['accessibility', 'seo', 'security', 'performance', 'structural', 'style'];
    categories.forEach(category => {
      stats.byCategory[category] = issues.filter(i => i.category === category).length;
    });
    
    return stats;
  });
};

export const useSelectedIssuesData = () => {
  return useAppStore((state) => {
    const selectedIds = state.selectedIssues;
    const allIssues = state.filteredIssues;
    return allIssues.filter(issue => selectedIds.includes(issue.id));
  });
};