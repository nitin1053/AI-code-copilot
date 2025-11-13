#!/bin/bash

# AI Code Copilot - Build Script

echo "🔨 Building AI Code Copilot..."

# Build backend
echo "📦 Building backend..."
cd backend
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Backend build failed"
    exit 1
fi
echo "✅ Backend build complete"
cd ..

# Build frontend  
echo "🎨 Building frontend..."
cd frontend
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Frontend build failed"
    exit 1
fi
echo "✅ Frontend build complete"
cd ..

# Build CLI
echo "⚡ Building CLI..."
cd cli
npm run build
if [ $? -ne 0 ]; then
    echo "❌ CLI build failed"
    exit 1
fi
echo "✅ CLI build complete"
cd ..

echo "🎉 All builds completed successfully!"
echo ""
echo "📁 Build outputs:"
echo "  - Backend: backend/dist/"
echo "  - Frontend: frontend/dist/"
echo "  - CLI: cli/dist/"
echo ""
echo "🚀 Ready for deployment!"