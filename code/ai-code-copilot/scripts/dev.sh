#!/bin/bash

# AI Code Copilot - Development Script

echo "🚀 Starting AI Code Copilot in development mode..."

# Check if dependencies are installed
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    cd frontend && npm install && cd ..
fi

if [ ! -d "cli/node_modules" ]; then
    echo "📦 Installing CLI dependencies..."
    cd cli && npm install && cd ..
fi

# Start development servers concurrently
echo "🔥 Starting development servers..."
echo ""
echo "Backend will be available at: http://localhost:5000"
echo "Frontend will be available at: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Use concurrently to run both servers
npx concurrently \
  --names "BACKEND,FRONTEND" \
  --prefix-colors "blue,green" \
  "cd backend && npm run dev" \
  "cd frontend && npm run dev"