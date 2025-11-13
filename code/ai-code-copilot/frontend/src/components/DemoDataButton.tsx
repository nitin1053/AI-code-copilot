import React from 'react';
import { Zap, Upload, BarChart3 } from 'lucide-react';
import { useAppStore } from '../store';
import { ScanResult, Issue, FixResult } from '../types';

const DemoDataButton: React.FC = () => {
  const { addScanResult, addFixResult, setActiveTab } = useAppStore();

  const generateMockData = () => {
    // Generate mock issues with realistic code snippets
    const mockIssues: Issue[] = [
      {
        id: 'issue-1',
        file: 'src/components/Header.tsx',
        line: 15,
        column: 8,
        category: 'accessibility',
        severity: 'critical',
        type: 'img-alt',
        message: 'Image missing alt text',
        description: 'All images must have descriptive alt text for screen readers',
        element: '<img src="/logo.png" className="w-32 h-8" />',
        context: {
          before: '<header className="bg-white shadow-sm">',
          current: '<img src="/logo.png" className="w-32 h-8" />',
          after: '<nav className="ml-8">'
        },
        suggestion: {
          fix: '<img src="/logo.png" className="w-32 h-8" alt="Company logo" />',
          explanation: 'Alt text provides context for screen readers and improves accessibility',
          confidence: 0.95,
          references: ['https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html']
        }
      },
      {
        id: 'issue-2',
        file: 'src/components/Button.tsx',
        line: 23,
        column: 12,
        category: 'accessibility',
        severity: 'high',
        type: 'color-contrast',
        message: 'Insufficient color contrast',
        description: 'Text color does not meet WCAG AA contrast requirements',
        element: '<button style={{color: "#666", backgroundColor: "#ccc"}} onClick={handleClick}>Submit</button>',
        context: {
          before: 'const Button = ({ children, onClick }) => {',
          current: '<button style={{color: "#666", backgroundColor: "#ccc"}} onClick={handleClick}>Submit</button>',
          after: '};'
        },
        suggestion: {
          fix: '<button style={{color: "#333", backgroundColor: "#f0f0f0"}} onClick={handleClick}>Submit</button>',
          explanation: 'Higher contrast improves readability for users with visual impairments',
          confidence: 0.88,
          references: ['https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html']
        }
      },
      {
        id: 'issue-3',
        file: 'src/pages/Dashboard.tsx',
        line: 45,
        column: 20,
        category: 'security',
        severity: 'high',
        type: 'unsafe-innerHTML',
        message: 'Potential XSS vulnerability',
        description: 'User input is rendered without sanitization',
        element: '<div dangerouslySetInnerHTML={{__html: userInput}} />',
        context: {
          before: 'const renderContent = () => {',
          current: '<div dangerouslySetInnerHTML={{__html: userInput}} />',
          after: '};'
        },
        suggestion: {
          fix: '<div>{DOMPurify.sanitize(userInput)}</div>',
          explanation: 'Sanitizing input prevents malicious script injection attacks',
          confidence: 0.92,
          references: ['https://owasp.org/www-community/attacks/xss/']
        }
      },
      {
        id: 'issue-4',
        file: 'src/components/Modal.tsx',
        line: 67,
        column: 5,
        category: 'performance',
        severity: 'medium',
        type: 'large-image',
        message: 'Large image file detected',
        description: 'Image file size exceeds recommended limits',
        element: '<img src="/banner.jpg" className="w-full h-64 object-cover" />',
        context: {
          before: '<div className="modal-content">',
          current: '<img src="/banner.jpg" className="w-full h-64 object-cover" />',
          after: '</div>'
        },
        suggestion: {
          fix: '<img src="/banner.webp" className="w-full h-64 object-cover" loading="lazy" />',
          explanation: 'Using WebP format and lazy loading improves page load times',
          confidence: 0.75,
          references: ['https://web.dev/fast/']
        }
      },
      {
        id: 'issue-5',
        file: 'src/styles/global.css',
        line: 12,
        column: 1,
        category: 'style',
        severity: 'low',
        type: 'unused-css',
        message: 'Unused CSS rule',
        description: 'CSS rule is not used anywhere in the codebase',
        element: '.unused-class { color: red; font-weight: bold; }',
        context: {
          before: '/* Component styles */',
          current: '.unused-class { color: red; font-weight: bold; }',
          after: '.button-primary {'
        },
        suggestion: {
          fix: '/* Removed unused CSS rule */',
          explanation: 'Removing unused CSS improves performance',
          confidence: 0.82,
          references: ['https://web.dev/unused-css-rules/']
        }
      },
      {
        id: 'issue-6',
        file: 'src/components/Form.tsx',
        line: 34,
        column: 15,
        category: 'accessibility',
        severity: 'medium',
        type: 'missing-label',
        message: 'Form input missing label',
        description: 'All form inputs must have associated labels',
        element: '<input type="email" placeholder="Email" onChange={handleEmailChange} />',
        context: {
          before: '<div className="form-group">',
          current: '<input type="email" placeholder="Email" onChange={handleEmailChange} />',
          after: '</div>'
        },
        suggestion: {
          fix: '<label htmlFor="email">Email</label><input id="email" type="email" placeholder="Email" onChange={handleEmailChange} />',
          explanation: 'Labels help screen readers identify form fields',
          confidence: 0.90,
          references: ['https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions.html']
        }
      },
      {
        id: 'issue-7',
        file: 'src/utils/api.ts',
        line: 89,
        column: 25,
        category: 'security',
        severity: 'critical',
        type: 'insecure-http',
        message: 'Insecure HTTP request',
        description: 'API request uses HTTP instead of HTTPS',
        element: 'fetch("http://api.example.com/data")',
        context: {
          before: 'const fetchData = async () => {',
          current: 'fetch("http://api.example.com/data")',
          after: '.then(response => response.json())'
        },
        suggestion: {
          fix: 'fetch("https://api.example.com/data")',
          explanation: 'HTTPS encrypts data in transit and prevents man-in-the-middle attacks',
          confidence: 0.98,
          references: ['https://owasp.org/www-community/controls/SecureCommunications']
        }
      },
      {
        id: 'issue-8',
        file: 'src/components/Navigation.tsx',
        line: 56,
        column: 10,
        category: 'seo',
        severity: 'medium',
        type: 'missing-meta-description',
        message: 'Missing meta description',
        description: 'Page is missing meta description for SEO',
        element: '<head><title>Dashboard</title></head>',
        context: {
          before: 'export default function Layout() {',
          current: '<head><title>Dashboard</title></head>',
          after: '<body>'
        },
        suggestion: {
          fix: '<head><title>Dashboard</title><meta name="description" content="AI-powered code analysis dashboard for web applications" /></head>',
          explanation: 'Meta descriptions improve search engine rankings and click-through rates',
          confidence: 0.85,
          references: ['https://developers.google.com/search/docs/advanced/appearance/snippet']
        }
      }
    ];

    // Create mock scan result
    const mockScanResult: ScanResult = {
      id: 'scan-demo-' + Date.now(),
      timestamp: new Date().toISOString(),
      files: [
        {
          path: 'src/components/Header.tsx',
          content: '',
          size: 1254,
          type: 'tsx',
          lastModified: new Date()
        },
        {
          path: 'src/components/Button.tsx',
          content: '',
          size: 856,
          type: 'tsx',
          lastModified: new Date()
        },
        {
          path: 'src/pages/Dashboard.tsx',
          content: '',
          size: 3421,
          type: 'tsx',
          lastModified: new Date()
        },
        {
          path: 'src/components/Modal.tsx',
          content: '',
          size: 1987,
          type: 'tsx',
          lastModified: new Date()
        },
        {
          path: 'src/styles/global.css',
          content: '',
          size: 567,
          type: 'css',
          lastModified: new Date()
        }
      ],
      issues: mockIssues,
      summary: {
        totalFiles: 5,
        totalIssues: 8,
        criticalIssues: 2,
        highIssues: 2,
        mediumIssues: 3,
        lowIssues: 1,
        infoIssues: 0,
        categoryCounts: {
          accessibility: 3,
          security: 2,
          performance: 1,
          seo: 1,
          structural: 0,
          style: 1
        }
      },
      performance: {
        scanTime: 1250,
        aiProcessingTime: 850,
        cacheHits: 2
      }
    };

    // Create mock fix results
    const mockFixResult: FixResult = {
      id: 'fix-demo-' + Date.now(),
      timestamp: new Date().toISOString(),
      applied: [
        {
          issueId: 'issue-1',
          originalCode: '<img src="/logo.png" />',
          fixedCode: '<img src="/logo.png" alt="Company logo" />',
          explanation: 'Added descriptive alt text for accessibility compliance',
          confidence: 0.95,
          manual: false,
          aiGenerated: true
        },
        {
          issueId: 'issue-3',
          originalCode: '<div dangerouslySetInnerHTML={{__html: userInput}} />',
          fixedCode: '<div>{sanitizeHtml(userInput)}</div>',
          explanation: 'Replaced dangerouslySetInnerHTML with safe text rendering',
          confidence: 0.92,
          manual: false,
          aiGenerated: true
        },
        {
          issueId: 'issue-5',
          originalCode: '.unused-class { color: red; }',
          fixedCode: '/* Removed unused CSS rule */',
          explanation: 'Removed unused CSS rule to reduce bundle size',
          confidence: 0.82,
          manual: false,
          aiGenerated: false
        }
      ],
      failed: [
        {
          issueId: 'issue-2',
          error: 'Unable to determine optimal color combination automatically'
        }
      ],
      summary: {
        totalRequested: 4,
        successfullyApplied: 3,
        failed: 1,
        backupsCreated: 3
      }
    };

    // Add to store
    addScanResult(mockScanResult);
    addFixResult(mockFixResult);
    
    // Switch to stats tab to show results
    setTimeout(() => {
      setActiveTab('stats');
    }, 500);
  };

  return (
    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-blue-900">Demo Mode</h3>
          <p className="text-sm text-blue-700">Experience the analytics dashboard with sample data</p>
        </div>
        <BarChart3 size={24} className="text-blue-600" />
      </div>
      
      <button
        onClick={generateMockData}
        className="w-full flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
      >
        <Zap size={16} className="mr-2" />
        Load Demo Data & View Analytics
      </button>
      
      <div className="mt-3 text-xs text-blue-600">
        <p>• 8 sample issues across 5 files</p>
        <p>• 3 AI-generated fixes with confidence scores</p>
        <p>• Comprehensive analytics dashboard</p>
      </div>
    </div>
  );
};

export default DemoDataButton;