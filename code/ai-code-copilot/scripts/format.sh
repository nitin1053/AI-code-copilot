#!/bin/bash

# AI Code Copilot - Format Script

echo "🎨 Formatting code across all packages..."

# Format backend
echo "📦 Formatting backend..."
cd backend
npm run format
cd ..

# Format frontend
echo "🎨 Formatting frontend..."
cd frontend  
npm run format
cd ..

# Format CLI
echo "⚡ Formatting CLI..."
cd cli
npm run format
cd ..

# Format root files
echo "📄 Formatting root files..."
npx prettier --write "*.md" "*.json" "*.yml" "*.yaml"

echo "✨ All files formatted successfully!"