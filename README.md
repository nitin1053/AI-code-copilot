# AI Code Copilot

An AI-powered Code Copilot that scans and improves the quality of web application codebases. Built for the Gen AI Hackathon.

## Overview

This tool analyzes HTML, JSX, TSX, and CSS files to detect and fix common issues across multiple categories:

- **Structural**: Invalid nesting, duplicate IDs, broken links
- **Accessibility (WCAG 2.2 AA)**: Missing alt text, color contrast, keyboard navigation
- **SEO**: Missing metadata, semantic tags, JSON-LD schema
- **Security**: XSS vulnerabilities, CSP issues, unsafe attributes
- **Performance**: Unoptimized images, unused CSS, DOM depth
- **Internationalization**: Missing locale attributes, untranslated strings

## Features

- 🔍 **Smart Code Scanning**: Parse and analyze web application files
- 🎯 **AI-Suggested Fixes**: Generate minimal patches with Groq AI
- 🎨 **Design System Validation**: Enforce design tokens and style consistency
- 🛡️ **Security & Privacy**: Automatic PII/secrets redaction
- 📊 **Performance Optimization**: File-system caching for repeated scans
- 🔄 **Verification Loop**: Re-scan after fixes to prove improvements
- 🌐 **Multi-Interface**: Web UI, CLI, and API access

## Project Structure

```
ai-code-copilot/
├── backend/          # Express.js API server
├── frontend/         # React web interface
├── cli/              # Command-line interface
├── design-tokens/    # Design system tokens
├── examples/         # Sample problematic files
└── scripts/          # Build and development scripts
```

## Quick Start

### Prerequisites

- Node.js 18+ 
- MySQL database
- Groq API key

### Installation

1. Clone the repository:
```bash
git clone <repo-url>
cd  code
cd ai-code-copilot
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your Groq API key and database credentials
```

4. Set up the database:
```bash
cd backend
npm run db:push
```

5. Start development servers:
```bash
npm run dev
```

This will start:
- Backend API: http://localhost:5000
- Frontend UI: http://localhost:3000

### CLI Usage

Install the CLI globally:
```bash
cd cli
npm install -g .
```

Scan a project:
```bash
ai-copilot scan ./my-project
```

Apply fixes:
```bash
ai-copilot fix ./my-project --auto
```

## API Endpoints

- `POST /api/scan` - Scan files for issues
- `POST /api/fix` - Generate and apply fixes
- `GET /api/tokens` - Validate design tokens
- `GET /api/health` - Health check

## Configuration

Configure the tool via environment variables in `.env`:

- `GROQ_API_KEY` - Your Groq API key
- `DB_*` - Database connection settings
- `AI_*` - AI model parameters
- `CACHE_TTL` - Cache duration in seconds

## Development

### Backend Development
```bash
cd backend
npm run dev    # Start with hot reload
npm run test   # Run tests
npm run lint   # Check code style
```

### Frontend Development
```bash
cd frontend
npm run dev    # Start Vite dev server
npm run test   # Run Vitest tests
npm run build  # Build for production
```

### CLI Development
```bash
cd cli
npm run dev    # Start with hot reload
npm run build  # Build for distribution
npm link       # Link for local testing
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, MySQL, Prisma
- **Frontend**: React, Vite, TypeScript, TailwindCSS, Zustand
- **CLI**: Commander.js, Inquirer, Chalk
- **AI**: Groq SDK (Llama 3 models)
- **Analysis**: Cheerio, Babel Parser, PostCSS, Lighthouse
- **Testing**: Jest, Vitest, Testing Library

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation in `/docs`
- Review example usage in `/examples`