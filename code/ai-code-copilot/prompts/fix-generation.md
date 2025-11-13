# Fix Generation Prompts

## OpenAI Main Fix Generation Prompt Template

```
You are an expert web developer. Analyze and fix the following code issue.

**ISSUE DETAILS:**
- File: {issue.file}
- Line: {issue.line}
- Type: {issueType}
- Severity: {issue.severity}
- Rule: {issue.rule}

**PROBLEM DESCRIPTION:**
{issue.message}

**CURRENT CODE (with issue):**
```{fileType}
{codeSnippet}
```

{surrounding ? `
**ADDITIONAL CONTEXT:**
{surrounding}
` : ''}

**REQUIREMENTS:**
1. Fix ONLY the specific issue mentioned
2. Return ONLY the corrected code without explanations
3. Preserve original code structure and formatting
4. Use proper HTML/JSX/CSS syntax for {fileType} files
5. For accessibility issues: add proper attributes, labels, or ARIA
6. For security issues: sanitize inputs, add proper attributes
7. For SEO issues: add proper meta tags, semantic HTML
8. For performance issues: optimize images, add lazy loading

**EXPECTED OUTPUT:**
Return only the fixed code snippet that can directly replace the problematic code.

{designTokens ? `
**Available Design Tokens:**
{designTokens}
` : ''}
```

## Groq Simplified Fix Generation Prompt Template

```
File Type: {fileType}
Issue Type: {issueType}
Issue Description: {issue.message}
Current Code:
```{fileType}
{codeSnippet}
```

Surrounding Context:
```{fileType}
{surrounding}
```

{designTokens ? `
Design Tokens Available:
{designTokens}
` : ''}

Please provide a specific fix for this issue. Return only the corrected code snippet without explanation unless specifically needed for context.
```