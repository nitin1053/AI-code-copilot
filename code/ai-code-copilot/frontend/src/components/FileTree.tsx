import React, { useState, useCallback, useRef } from 'react';
import { 
  ChevronRight, 
  ChevronDown, 
  File, 
  Folder, 
  FolderOpen,
  Upload,
  Scan,
  AlertCircle,
  CheckCircle2,
  Plus,
  FolderPlus,
  Trash2,
  X
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { clsx } from 'clsx';
import { FileNode } from '../types';
import { useAppStore } from '../store';

interface FileTreeProps {
  className?: string;
}

interface FileTreeComponentProps {
  node: FileNode;
  level: number;
  onRemoveFile?: (filePath: string) => void;
}

const FileTreeComponent: React.FC<FileTreeComponentProps> = ({ node, level, onRemoveFile }) => {
  const {
    selectedFiles,
    toggleFileSelection,
    setCurrentFile,
    currentFile
  } = useAppStore();

  const [isExpanded, setIsExpanded] = useState(node.isExpanded || false);
  const [isHovered, setIsHovered] = useState(false);
  
  const isSelected = selectedFiles.includes(node.path);
  const isCurrent = currentFile === node.path;
  
  const handleToggleExpanded = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === 'directory') {
      setIsExpanded(!isExpanded);
    }
  }, [isExpanded, node.type]);
  
  const handleSelect = useCallback(() => {
    if (node.type === 'file') {
      toggleFileSelection(node.path);
      setCurrentFile(node.path);
    }
  }, [node.path, node.type, toggleFileSelection, setCurrentFile]);

  const handleRemove = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onRemoveFile) {
      onRemoveFile(node.path);
    }
  }, [node.path, onRemoveFile]);
  
  const indentStyle = { paddingLeft: `${level * 16 + 8}px` };
  
  const getFileIcon = () => {
    if (node.type === 'directory') {
      return isExpanded ? <FolderOpen size={16} /> : <Folder size={16} />;
    }
    return <File size={16} />;
  };
  
  const getIssueIndicator = () => {
    if (node.issueCount && node.issueCount > 0) {
      return (
        <span className={clsx(
          "ml-auto text-xs px-1.5 py-0.5 rounded-full",
          node.issueCount > 5 ? "bg-red-100 text-red-800" :
          node.issueCount > 2 ? "bg-yellow-100 text-yellow-800" :
          "bg-blue-100 text-blue-800"
        )}>
          {node.issueCount}
        </span>
      );
    }
    return null;
  };

  return (
    <div>
      <div
        className={clsx(
          "group flex items-center py-1 px-2 cursor-pointer hover:bg-gray-100 text-sm",
          isSelected && "bg-blue-50 text-blue-700",
          isCurrent && "bg-blue-100 border-r-2 border-blue-500"
        )}
        style={indentStyle}
        onClick={handleSelect}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {node.type === 'directory' && (
          <button
            onClick={handleToggleExpanded}
            className="mr-1 p-0.5 hover:bg-gray-200 rounded"
          >
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        )}
        
        <span className="mr-2 text-gray-500">
          {getFileIcon()}
        </span>
        
        <span className="flex-1 truncate">
          {node.name}
        </span>
        
        {node.type === 'file' && isSelected && (
          <CheckCircle2 size={14} className="text-blue-500 ml-1" />
        )}
        
        {/* Remove button for individual files */}
        {node.type === 'file' && isHovered && onRemoveFile && (
          <button
            onClick={handleRemove}
            className="ml-1 p-0.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove file"
          >
            <X size={12} />
          </button>
        )}
        
        {getIssueIndicator()}
      </div>
      
      {node.type === 'directory' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeComponent
              key={child.path}
              node={child}
              level={level + 1}
              onRemoveFile={onRemoveFile}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const FileTree: React.FC<FileTreeProps> = ({ className }) => {
  const {
    fileTree,
    selectedFiles,
    setFileTree,
    setSelectedFiles,
    isScanning
  } = useAppStore();

  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    addFilesToTree(acceptedFiles);
  }, []);

  const addFilesToTree = useCallback((files: File[]) => {
    // Convert File objects to FileNode structure
    const processFiles = async (files: File[]): Promise<FileNode[]> => {
      const fileNodes: FileNode[] = [];
      
      for (const file of files) {
        // Create a simple file structure
        const pathParts = file.webkitRelativePath ? 
          file.webkitRelativePath.split('/') : 
          [file.name];
        
        const node: FileNode = {
          name: file.name,
          path: file.webkitRelativePath || file.name,
          type: 'file',
          size: file.size,
          isSelected: false,
          issueCount: 0
        };
        
        fileNodes.push(node);
      }
      
      return fileNodes;
    };

    processFiles(files).then(nodes => {
      // Merge with existing files, avoiding duplicates
      const existingPaths = new Set(fileTree.map(node => node.path));
      const newNodes = nodes.filter(node => !existingPaths.has(node.path));
      
      if (newNodes.length > 0) {
        const updatedTree = [...fileTree, ...newNodes];
        setFileTree(updatedTree);
        
        // Auto-select supported file types from new files
        const supportedNewFiles = newNodes
          .filter(node => 
            node.name.match(/\.(html|jsx|tsx|css)$/i)
          )
          .map(node => node.path);
        
        if (supportedNewFiles.length > 0) {
          setSelectedFiles([...selectedFiles, ...supportedNewFiles]);
        }
      }
    });
  }, [fileTree, selectedFiles, setFileTree, setSelectedFiles]);

  const handleAddFiles = () => {
    fileInputRef.current?.click();
  };

  const handleAddFolder = () => {
    folderInputRef.current?.click();
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      addFilesToTree(Array.from(files));
    }
    // Reset input value to allow selecting the same files again
    event.target.value = '';
  };

  const handleFolderInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      addFilesToTree(Array.from(files));
    }
    // Reset input value to allow selecting the same folder again
    event.target.value = '';
  };

  const handleClearAll = () => {
    setFileTree([]);
    setSelectedFiles([]);
  };

  const handleRemoveFile = (filePath: string) => {
    const updatedTree = fileTree.filter(node => node.path !== filePath);
    setFileTree(updatedTree);
    
    const updatedSelected = selectedFiles.filter(path => path !== filePath);
    setSelectedFiles(updatedSelected);
  };

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'text/html': ['.html', '.htm'],
      'text/javascript': ['.js', '.jsx'],
      'text/typescript': ['.ts', '.tsx'],
      'text/css': ['.css'],
    },
    multiple: true,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    noClick: true, // Disable click on dropzone since we have separate buttons
  });

  const handleClearSelection = () => {
    setSelectedFiles([]);
  };

  const handleSelectAll = () => {
    const allFiles = fileTree
      .filter(node => node.type === 'file')
      .map(node => node.path);
    setSelectedFiles(allFiles);
  };

  return (
    <div className={clsx("flex flex-col h-full bg-white border-r border-gray-200", className)}>
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".html,.htm,.js,.jsx,.ts,.tsx,.css"
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />
      <input
        ref={folderInputRef}
        type="file"
        {...({ webkitdirectory: '' } as any)}
        multiple
        onChange={handleFolderInputChange}
        style={{ display: 'none' }}
      />

      {/* Header */}
      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <h3 className="text-sm font-semibold text-gray-900">Project Files</h3>
            {fileTree.length > 0 && (
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                {fileTree.length} file{fileTree.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          
          {/* Action buttons */}
          <div className="flex items-center space-x-1">
            <button
              onClick={handleAddFiles}
              className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
              title="Add Files"
            >
              <Plus size={16} />
            </button>
            <button
              onClick={handleAddFolder}
              className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
              title="Add Folder"
            >
              <FolderPlus size={16} />
            </button>
            {fileTree.length > 0 && (
              <button
                onClick={handleClearAll}
                className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Clear All Files"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
        
        {selectedFiles.length > 0 && (
          <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
            <span>{selectedFiles.length} files selected</span>
            <div className="space-x-1">
              <button
                onClick={handleSelectAll}
                className="text-blue-600 hover:text-blue-800"
              >
                All
              </button>
              <span>•</span>
              <button
                onClick={handleClearSelection}
                className="text-gray-500 hover:text-gray-700"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-auto" {...getRootProps()}>
        {fileTree.length === 0 ? (
          <div
            className={clsx(
              "m-4 p-8 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors",
              isDragActive ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-gray-400"
            )}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 mb-1">
              Drop files here or use the + buttons above
            </p>
            <p className="text-xs text-gray-500">
              Supports HTML, JSX, TSX, CSS files
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Drag overlay for when files exist */}
            {isDragActive && (
              <div className="absolute inset-0 bg-blue-50 bg-opacity-90 border-2 border-blue-400 border-dashed rounded-lg z-10 flex items-center justify-center">
                <div className="text-center">
                  <Plus className="mx-auto h-8 w-8 text-blue-500 mb-2" />
                  <p className="text-sm text-blue-700 font-medium">
                    Drop to add more files
                  </p>
                </div>
              </div>
            )}
            
            <div className="py-2">
              {fileTree.map((node) => (
                <FileTreeComponent
                  key={node.path}
                  node={node}
                  level={0}
                  onRemoveFile={handleRemoveFile}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {selectedFiles.length > 0 && (
        <div className="p-3 border-t border-gray-200 space-y-2">
          <button
            onClick={() => {
              // This will be handled by the parent component
              console.log('Scan files:', selectedFiles);
            }}
            disabled={isScanning}
            className={clsx(
              "w-full flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
              isScanning
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700"
            )}
          >
            {isScanning ? (
              <>
                <div className="animate-spin mr-2 h-4 w-4 border-2 border-gray-300 border-t-gray-600 rounded-full" />
                Scanning...
              </>
            ) : (
              <>
                <Scan size={16} className="mr-2" />
                Scan Files
              </>
            )}
          </button>
          
          <div className="text-xs text-gray-500 text-center">
            {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
          </div>
        </div>
      )}
    </div>
  );
};

export default FileTree;