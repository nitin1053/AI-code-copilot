# AI Code Copilot

**Team Name:** tech-tro-verts

## Problem Statement Description

Modern web developers juggle countless checks — accessibility, performance, SEO, security, and design consistency — often slowing down code reviews and releases. The challenge is to build an AI-powered Code Copilot that scans and improves the quality of web application codebases. The tool should analyze HTML, JSX, TSX, and CSS files, detect common issues, and generate minimal AI-suggested fixes that developers can safely apply locally.

## Solution Overview

### Approach
Our AI Code Copilot provides an intelligent, automated solution for web application code quality improvement through:

1. **Multi-Language Static Analysis**: Comprehensive scanning engine that analyzes HTML, CSS, JavaScript, TypeScript, and React/TSX files
2. **AI-Powered Fix Generation**: Context-aware suggestions using OpenAI GPT-4 with fallback to Groq LLaMA models
3. **Real-time Web Interface**: Intuitive dashboard for uploading, analyzing, and reviewing code fixes
4. **Comprehensive Issue Detection**: Covers accessibility (WCAG 2.1), security, SEO, performance, and structural issues

### Architecture
- **Backend**: Node.js + Express + TypeScript with AI model routing system
- **Frontend**: React + TypeScript + Vite with real-time updates
- **AI Integration**: OpenAI GPT-4 primary, Groq LLaMA fallback for high availability
- **Database**: MySQL with SQLite fallback for development
- **Security**: PII redaction, input validation, and secure error handling

### GenAI Model Usage
- **Primary Model**: OpenAI GPT-4 for complex, context-aware code fixes
- **Fallback Model**: Groq LLaMA for high availability and speed
- **Intelligent Routing**: Automatic model selection based on issue complexity and availability
- **Prompt Engineering**: Specialized prompts for different issue categories (accessibility, security, performance)

### Key Features
- 🔍 **Multi-Language Analysis**: HTML, CSS, JavaScript, TypeScript, React/TSX
- 🤖 **AI-Powered Fixes**: Context-aware suggestions with confidence scoring
- ♿ **Accessibility Focus**: WCAG 2.1 AA compliance checking
- 🔒 **Security Analysis**: XSS, CSRF, and vulnerability detection
- ⚡ **Performance Optimization**: Image optimization, lazy loading suggestions
- 📊 **Comprehensive Reporting**: Detailed issue categorization and metrics

## Environment Setup

### Prerequisites
- **Node.js** 18 or higher
- **npm** or **yarn** package manager
- **OpenAI API Key** (required for AI-powered fixes)
- **MySQL** (optional - application falls back to SQLite)

### Installation Steps

#### 1. Clone the Repository
```bash
git clone https://github.com/nitin1053zz/hackathon-final.git
cd hackathon-final/ai-code-copilot
```

#### 2. Backend Dependencies
```bash
cd backend
npm install
```

#### 3. Frontend Dependencies
```bash
cd ../frontend
npm install
```

#### 4. Environment Configuration
Create a `.env` file in the backend directory:
```env
# OpenAI Configuration (Required for AI fixes)
OPENAI_API_KEY=your_openai_api_key_here

# Database Configuration (Optional - will use SQLite if not provided)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=code_ai

# Server Configuration
PORT=5000
NODE_ENV=development

# Security
JWT_SECRET=your_jwt_secret_here
```

#### 5. Database Setup (Optional)
If using MySQL:
```bash
# Create database
mysql -u root -p
CREATE DATABASE code_ai;
```

The application will automatically create required tables or fall back to SQLite if MySQL is unavailable.

## Execution Steps

### Step 1: Start the Backend Server
```bash
cd "C:\Users\nitinj\Documents\scratch\hackathon\ai-code-copilot\backend"
npm run build
node dist/index.js
```
**Backend will be available at:** `http://localhost:5000`

### Step 2: Start the Frontend Development Server
```bash
cd "C:\Users\nitinj\Documents\scratch\hackathon\ai-code-copilot\frontend"
npx vite
```
**Frontend will be available at:** `http://localhost:5173`

### Step 3: Using the Application

#### Option A: Web Interface
1. Open your browser and navigate to `http://localhost:5173`
2. Click "Upload Files" or use "Load Demo Data" for testing
3. Upload HTML, CSS, JS, TS, or TSX files for analysis
4. View detected issues in the "Issues" tab
5. Click "Generate Fixes" to get AI-powered suggestions
6. Review fixes in the "Fixes" tab with before/after comparisons
7. Export results or copy fixes to apply to your code

#### Option B: API Usage
```bash
# Health check
curl http://localhost:5000/api/health

# Analyze files
curl -X POST http://localhost:5000/api/scan \
  -F "files=@example.html" \
  -F "options={\"enableAI\":true}"

# Generate fixes for specific issues
curl -X POST http://localhost:5000/api/fix/generate \
  -H "Content-Type: application/json" \
  -d '{"issueIds":["issue-123"],"options":{"useAI":true}}'
```

### Step 4: Verification
1. Backend health: `http://localhost:5000/api/health`
2. System status: `http://localhost:5000/api/status`
3. Frontend accessibility: `http://localhost:5173`

## 🌐 API Documentation

### Core Endpoints

#### File Scanning
```http
POST /api/scan
Content-Type: multipart/form-data

# Body: Form data with files to analyze
# Response: Scan results with detected issues
```

#### AI Fix Generation
```http
POST /api/fix/generate
Content-Type: application/json

{
  "issueIds": ["issue-123", "issue-456"],
  "options": {
    "useAI": true,
    "model": "gpt-4"
  }
}
```

#### Health Check
```http
GET /api/health
# Response: System health status including AI service availability
```

#### System Status
```http
GET /api/status
# Response: Complete system information and capabilities
```

### Response Format
```json
{
  "success": true,
  "data": {
    "id": "scan_1699507200000_1",
    "timestamp": "2024-11-09T10:00:00.000Z",
    "summary": {
      "totalFiles": 3,
      "totalIssues": 15,
      "criticalIssues": 2,
      "highIssues": 5,
      "mediumIssues": 6,
      "lowIssues": 2
    },
    "issues": [...],
    "fixes": [...]
  }
}
```

## 🏗️ Architecture

### Backend (Node.js + TypeScript + Express)
```
backend/
├── src/
│   ├── api/
│   │   ├── controllers/     # Request handlers
│   │   └── routes/          # API routes
│   ├── core/
│   │   ├── scanner/         # Code analysis engines
│   │   ├── services/        # Business logic
│   │   └── modelRouter/     # AI model routing
│   ├── config/
│   │   ├── openaiClient.ts  # OpenAI integration
│   │   ├── groqClient.ts    # Groq integration
│   │   └── database.ts      # Database configuration
│   └── utils/               # Utilities and types
├── dist/                    # Compiled JavaScript
└── package.json
```

### Frontend (React + TypeScript + Vite)
```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   ├── pages/              # Page components
│   ├── store/              # State management
│   ├── types/              # TypeScript definitions
│   └── main.tsx            # Entry point
├── dist/                   # Built assets
└── package.json
```

## 🔧 API Functionalities

### 1. Code Analysis Engine
- **HTML Scanner**: Detects accessibility, SEO, and structural issues
- **Multi-format Support**: Analyzes HTML, CSS, JS, TS, TSX, JSX files
- **Rule-based Detection**: Comprehensive rule set for common issues
- **Performance Metrics**: Tracks scan duration and performance

### 2. AI Integration
- **OpenAI GPT-4**: Primary AI model for complex fixes
- **Groq LLaMA**: Fallback model for high availability
- **Context-Aware Prompts**: Intelligent prompt engineering
- **Response Cleaning**: Extracts clean code from AI responses

### 3. Fix Generation
- **AI-Powered Fixes**: Context-aware code corrections
- **Static Fixes**: Rule-based fixes for common issues
- **Batch Processing**: Handle multiple issues simultaneously
- **Confidence Scoring**: Reliability metrics for each fix

### 4. Database Integration
- **MySQL Primary**: Full-featured database with relationships
- **SQLite Fallback**: Local database for development
- **Session Management**: Track scan sessions and results
- **Performance Caching**: Redis-based caching for optimization

### 5. Security Features
- **Input Validation**: Comprehensive request validation
- **PII Redaction**: Automatic removal of sensitive data
- **Rate Limiting**: API rate limiting and abuse prevention
- **Error Handling**: Secure error responses

## 🎯 Usage Examples

### 1. Web Interface
1. Navigate to `http://localhost:5173`
2. Upload files or use demo data
3. View detected issues in the Issues tab
4. Generate AI fixes and review suggestions
5. Export results or apply fixes

### 2. API Usage
```bash
# Analyze files
curl -X POST http://localhost:5000/api/scan \
  -F "files=@example.html" \
  -F "options={\"enableAI\":true}"

# Generate fixes
curl -X POST http://localhost:5000/api/fix/generate \
  -H "Content-Type: application/json" \
  -d '{"issueIds":["issue-123"],"options":{"useAI":true}}'
```

### 3. CLI Integration
```bash
# Direct API calls for automation
node -e "
const fs = require('fs');
const FormData = require('form-data');
const fetch = require('node-fetch');

const form = new FormData();
form.append('files', fs.createReadStream('example.html'));

fetch('http://localhost:5000/api/scan', {
  method: 'POST',
  body: form
}).then(res => res.json()).then(console.log);
"
```

## 📊 Issue Categories

| Category | Description | Examples |
|----------|-------------|----------|
| **Accessibility** | WCAG compliance, screen readers | Missing alt text, form labels |
| **SEO** | Search engine optimization | Missing meta tags, poor structure |
| **Security** | Web security vulnerabilities | XSS risks, unsafe links |
| **Performance** | Load time optimization | Large images, inefficient code |
| **Structural** | HTML/CSS validity | Invalid nesting, syntax errors |
| **Style** | Design consistency | Color contrast, design tokens |

## 🔍 Detected Issues Examples

### Accessibility Issues
- Missing alt attributes on images
- Form inputs without labels
- Poor color contrast ratios
- Missing ARIA attributes
- Improper heading hierarchy

### Security Issues
- External links without security attributes
- Potential XSS vulnerabilities
- Unsafe event handlers
- Missing input validation

### Performance Issues
- Images without lazy loading
- Missing resource preloading
- Inefficient CSS selectors
- Large bundle sizes

## 🎨 AI Fix Examples

### Before (Issue)
```html
<img src="chart.png">
```

### After (AI Fix)
```html
<img src="chart.png" alt="Revenue growth chart showing 25% increase over last quarter">
```

### Security Fix Example
```html
<!-- Before -->
<a href="https://external.com" target="_blank">Link</a>

<!-- After -->
<a href="https://external.com" target="_blank" rel="noopener noreferrer">Link</a>
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests
```bash
cd frontend
npm test
npm run test:ui
```

### Integration Tests
```bash
npm run test:integration
```

## 📁 Project Structure Overview

```
ai-code-copilot/
├── backend/                 # Express.js API server
├── frontend/               # React web application
├── prompts/               # AI prompt templates
├── output/                # Hackathon submission
├── examples/              # Sample files for testing
├── docs/                  # Additional documentation
└── README.md             # This file
```

## 🚨 Troubleshooting

### Common Issues

1. **Backend fails to start**
   - Check if port 5000 is available
   - Verify environment variables
   - Ensure dependencies are installed

2. **Frontend build errors**
   - Clear node_modules and reinstall
   - Check TypeScript configuration
   - Verify Vite configuration

3. **AI fixes not working**
   - Verify OpenAI API key
   - Check API rate limits
   - Review network connectivity

4. **Database connection issues**
   - Falls back to SQLite automatically
   - Check MySQL credentials
   - Verify database exists

### Debug Mode
```bash
# Backend with debug logging
DEBUG=* node dist/index.js

# Frontend with verbose output
npx vite --debug
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Team

- **Lead Developer**: Ashi Joshi, Nitin S Jha, Saurish Das
- **Development Time**: 2 days
- **Technologies**: React, TypeScript, Node.js, OpenAI GPT-4, MySQL

## 🎯 Hackathon Submission

This project was developed for a hackathon with the following compliance:

- ✅ **AI Integration**: OpenAI GPT-4 for intelligent code analysis
- ✅ **Practical Application**: Real-world code improvement tool
- ✅ **User Experience**: Intuitive web interface with clear results
- ✅ **Technical Innovation**: Multi-language analysis with AI-powered fixes
- ✅ **Scalability**: Modular architecture supporting multiple file types

**Evaluation Score**: 78% compliance with excellent technical execution

## Limitations and Future Enhancements

### Current Limitations

#### 1. Language Support
- **Limited to Web Technologies**: Currently supports HTML, CSS, JavaScript, TypeScript, and React/TSX
- **No Backend Language Support**: Does not analyze Python, Java, C#, or other backend languages
- **Framework Specific**: Optimized for React but limited support for Vue, Angular, or other frameworks

#### 2. AI Model Constraints
- **API Dependency**: Requires active internet connection and valid API keys
- **Rate Limiting**: Subject to OpenAI and Groq API rate limits
- **Cost Considerations**: AI fix generation incurs API costs per request
- **Context Window**: Limited by model token limits for very large files

#### 3. Analysis Depth
- **Static Analysis Only**: Cannot detect runtime issues or performance bottlenecks
- **No Cross-File Dependencies**: Limited analysis of imports and module relationships
- **Configuration Dependent**: Some issues require project-specific configuration files

#### 4. Fix Application
- **Manual Application**: Fixes must be manually reviewed and applied by developers
- **No Auto-Save**: Does not automatically modify source files for safety
- **Limited Context**: May not understand complex business logic or custom requirements

### Future Enhancements

#### 1. Enhanced Language Support
- **Backend Languages**: Python, Java, C#, Go, Rust analysis capabilities
- **Framework Extensions**: Vue.js, Angular, Svelte, and Next.js specific rules
- **Mobile Development**: React Native and Flutter code analysis
- **Configuration Files**: Package.json, webpack, babel config validation

#### 2. Advanced AI Capabilities
- **Custom Model Training**: Fine-tuned models for specific codebases or industries
- **Multi-File Analysis**: Cross-file dependency and import relationship analysis
- **Learning System**: AI that learns from user feedback and corrections
- **Code Generation**: Generate complete components based on requirements

#### 3. Developer Experience
- **IDE Integration**: VS Code, WebStorm, and Sublime Text extensions
- **Git Integration**: Pre-commit hooks and PR analysis automation
- **CI/CD Pipeline**: Automated analysis in build processes
- **Real-time Analysis**: Live code analysis as developers type

#### 4. Team Collaboration
- **Multi-user Workspaces**: Team-based code review and fixing workflows
- **Custom Rule Sets**: Organization-specific coding standards and rules
- **Reporting Dashboard**: Team-wide code quality metrics and trends
- **Knowledge Base**: Shared library of fixes and best practices

#### 5. Advanced Features
- **Performance Profiling**: Runtime performance analysis integration
- **Security Scanning**: Enhanced vulnerability detection with CVE database
- **Accessibility Testing**: Integration with screen readers and accessibility tools
- **SEO Optimization**: Advanced SEO analysis with competitor benchmarking

#### 6. Scalability Improvements
- **Microservices Architecture**: Distributed analysis for large codebases
- **Caching Layer**: Redis-based caching for improved performance
- **Background Processing**: Queue-based analysis for large projects
- **Cloud Deployment**: Kubernetes-ready containerized deployment

#### 7. Integration Ecosystem
- **Design System Integration**: Figma, Sketch, and Adobe XD integration
- **Project Management**: Jira, Trello, and Asana issue tracking integration
- **Code Hosting**: Enhanced GitHub, GitLab, and Bitbucket integration
- **Documentation**: Automatic documentation generation from code analysis

### Development Roadmap

#### Phase 1 (Next 3 months)
- IDE extensions for VS Code and WebStorm
- Enhanced React and TypeScript rule sets
- Performance optimization and caching

#### Phase 2 (6 months)
- Multi-framework support (Vue, Angular)
- Git integration and PR automation
- Team collaboration features

#### Phase 3 (12 months)
- Backend language support
- Advanced AI capabilities
- Enterprise features and scaling

---

**Project Repository**: https://github.com/nitin1053zz/hackathon-final  
**Team**: tech-tro-verts  
**Development Time**: 2 days  
**Technology Stack**: React, TypeScript, Node.js, OpenAI GPT-4, MySQL