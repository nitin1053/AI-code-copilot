# AI Code Copilot - Prompts Directory

This directory contains all prompt templates used in the AI Code Copilot application for code analysis and fix generation.

## Prompt Categories

- **system-prompts.md** - Base system prompts for different issue types
- **fix-generation.md** - Core fix generation prompt templates
- **specialized-prompts.md** - Specialized prompts for specific use cases

## Usage

These prompts are used by:
- OpenAI GPT-4 integration (`openaiClient.ts`)
- Groq LLaMA integration (`groqClient.ts`) 
- Model routing system (`modelRouter.ts`)

The prompts are designed to generate accurate, minimal fixes for web development issues including accessibility, security, SEO, and performance optimizations.