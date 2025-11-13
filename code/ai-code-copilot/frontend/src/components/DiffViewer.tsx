import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight, oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { 
  X, 
  Copy, 
  Download, 
  Check, 
  RotateCcw, 
  Eye, 
  EyeOff,
  Sun,
  Moon,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppStore } from '../store';

interface DiffViewerProps {
  className?: string;
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  lineNumber?: number;
}

const DiffViewer: React.FC<DiffViewerProps> = ({ className }) => {
  const {
    selectedDiff,
    setSelectedDiff,
    showDiffViewer,
    setShowDiffViewer
  } = useAppStore();

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedSide, setCopiedSide] = useState<'original' | 'fixed' | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');

  if (!showDiffViewer || !selectedDiff) {
    return null;
  }

  // Simple diff algorithm - in a real app, you'd use a more sophisticated library
  const generateDiff = (original: string, fixed: string): DiffLine[] => {
    const originalLines = original.split('\n');
    const fixedLines = fixed.split('\n');
    const diff: DiffLine[] = [];

    // Very basic diff - this is simplified for demo purposes
    const maxLines = Math.max(originalLines.length, fixedLines.length);
    
    for (let i = 0; i < maxLines; i++) {
      const originalLine = originalLines[i] || '';
      const fixedLine = fixedLines[i] || '';
      
      if (originalLine === fixedLine) {
        diff.push({
          type: 'unchanged',
          content: originalLine,
          lineNumber: i + 1
        });
      } else {
        if (originalLine) {
          diff.push({
            type: 'removed',
            content: originalLine,
            lineNumber: i + 1
          });
        }
        if (fixedLine) {
          diff.push({
            type: 'added',
            content: fixedLine,
            lineNumber: i + 1
          });
        }
      }
    }
    
    return diff;
  };

  const diffLines = generateDiff(selectedDiff.original, selectedDiff.fixed);

  const handleCopy = async (content: string, side: 'original' | 'fixed') => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedSide(side);
      setTimeout(() => setCopiedSide(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    setShowDiffViewer(false);
    setSelectedDiff(undefined);
  };

  const getLanguage = (filename: string): string => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'html':
      case 'htm':
        return 'html';
      case 'css':
        return 'css';
      default:
        return 'text';
    }
  };

  const language = getLanguage(selectedDiff.issueId);
  const theme = isDarkMode ? oneDark : oneLight;

  return (
    <div
      className={clsx(
        "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50",
        className
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className={clsx(
          "bg-white rounded-lg shadow-xl overflow-hidden",
          isFullscreen 
            ? "w-full h-full rounded-none" 
            : "w-11/12 h-5/6 max-w-7xl"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Code Diff Viewer</h3>
            <p className="text-sm text-gray-600">Issue ID: {selectedDiff.issueId}</p>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* View Mode Toggle */}
            <div className="flex rounded-md bg-gray-200 p-1">
              <button
                onClick={() => setViewMode('split')}
                className={clsx(
                  "px-3 py-1 text-xs font-medium rounded transition-colors",
                  viewMode === 'split' 
                    ? "bg-white text-gray-900 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Split
              </button>
              <button
                onClick={() => setViewMode('unified')}
                className={clsx(
                  "px-3 py-1 text-xs font-medium rounded transition-colors",
                  viewMode === 'unified' 
                    ? "bg-white text-gray-900 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Unified
              </button>
            </div>
            
            {/* Controls */}
            <button
              onClick={() => setShowLineNumbers(!showLineNumbers)}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
              title={showLineNumbers ? 'Hide line numbers' : 'Show line numbers'}
            >
              {showLineNumbers ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
              title={isDarkMode ? 'Light mode' : 'Dark mode'}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            
            <button
              onClick={handleClose}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 h-full overflow-hidden">
          {viewMode === 'split' ? (
            <div className="flex h-full">
              {/* Original Code */}
              <div className="flex-1 border-r border-gray-200">
                <div className="flex items-center justify-between p-3 bg-red-50 border-b border-gray-200">
                  <h4 className="text-sm font-medium text-red-800">Original Code</h4>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleCopy(selectedDiff.original, 'original')}
                      className="flex items-center space-x-1 px-2 py-1 text-xs text-red-700 hover:text-red-900 transition-colors"
                    >
                      {copiedSide === 'original' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedSide === 'original' ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button
                      onClick={() => handleDownload(selectedDiff.original, 'original.txt')}
                      className="flex items-center space-x-1 px-2 py-1 text-xs text-red-700 hover:text-red-900 transition-colors"
                    >
                      <Download size={12} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
                <div className="h-full overflow-auto">
                  <SyntaxHighlighter
                    language={language}
                    style={theme}
                    showLineNumbers={showLineNumbers}
                    customStyle={{
                      margin: 0,
                      background: 'transparent',
                      fontSize: '13px',
                      lineHeight: '1.4'
                    }}
                  >
                    {selectedDiff.original}
                  </SyntaxHighlighter>
                </div>
              </div>

              {/* Fixed Code */}
              <div className="flex-1">
                <div className="flex items-center justify-between p-3 bg-green-50 border-b border-gray-200">
                  <h4 className="text-sm font-medium text-green-800">Fixed Code</h4>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleCopy(selectedDiff.fixed, 'fixed')}
                      className="flex items-center space-x-1 px-2 py-1 text-xs text-green-700 hover:text-green-900 transition-colors"
                    >
                      {copiedSide === 'fixed' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedSide === 'fixed' ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button
                      onClick={() => handleDownload(selectedDiff.fixed, 'fixed.txt')}
                      className="flex items-center space-x-1 px-2 py-1 text-xs text-green-700 hover:text-green-900 transition-colors"
                    >
                      <Download size={12} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
                <div className="h-full overflow-auto">
                  <SyntaxHighlighter
                    language={language}
                    style={theme}
                    showLineNumbers={showLineNumbers}
                    customStyle={{
                      margin: 0,
                      background: 'transparent',
                      fontSize: '13px',
                      lineHeight: '1.4'
                    }}
                  >
                    {selectedDiff.fixed}
                  </SyntaxHighlighter>
                </div>
              </div>
            </div>
          ) : (
            /* Unified View */
            <div className="h-full">
              <div className="flex items-center justify-between p-3 bg-gray-50 border-b border-gray-200">
                <h4 className="text-sm font-medium text-gray-800">Unified Diff</h4>
                <div className="flex items-center space-x-4 text-xs">
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-red-200 rounded"></div>
                    <span>Removed</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-green-200 rounded"></div>
                    <span>Added</span>
                  </div>
                </div>
              </div>
              <div className="h-full overflow-auto font-mono text-sm">
                {diffLines.map((line, index) => (
                  <div
                    key={index}
                    className={clsx(
                      "flex items-center px-4 py-1 border-l-4",
                      line.type === 'added' && "bg-green-50 border-green-400",
                      line.type === 'removed' && "bg-red-50 border-red-400",
                      line.type === 'unchanged' && "bg-white border-transparent"
                    )}
                  >
                    {showLineNumbers && (
                      <span className="w-12 text-xs text-gray-500 mr-4 select-none">
                        {line.lineNumber}
                      </span>
                    )}
                    <span
                      className={clsx(
                        "mr-2 select-none w-4 text-center",
                        line.type === 'added' && "text-green-600",
                        line.type === 'removed' && "text-red-600",
                        line.type === 'unchanged' && "text-gray-400"
                      )}
                    >
                      {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                    </span>
                    <span className="flex-1 whitespace-pre-wrap">
                      {line.content}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">
            Original: {selectedDiff.original.split('\n').length} lines • 
            Fixed: {selectedDiff.fixed.split('\n').length} lines
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                // This would trigger the actual fix application
                console.log('Apply fix for issue:', selectedDiff.issueId);
              }}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors"
            >
              Apply Fix
            </button>
            
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiffViewer;