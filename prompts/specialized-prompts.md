# Specialized Prompts

## Alt Text Generation Prompt

### System Prompt
```
You are an accessibility expert specializing in image alt text generation.
```

### User Prompt Template
```
Generate appropriate alt text for an image with src="{imageSrc}"{imageContext ? ` in the context: {imageContext}` : ''}. 

Guidelines:
- Be descriptive but concise (under 150 characters)
- Focus on the content and purpose of the image
- If it's decorative, return empty string
- If it's a logo/icon, mention that specifically

Return only the alt text without quotes or explanation.
```

## Meta Description Generation Prompt

### System Prompt
```
You are an SEO expert specializing in meta descriptions and web content optimization.
```

### User Prompt Template
```
Generate an SEO-friendly meta description for a web page.

Page Title: {title || 'Not provided'}
Page Content Sample:
{pageContent.substring(0, 500)}...

Requirements:
- 150-160 characters maximum
- Include primary keywords
- Be compelling and descriptive
- Avoid duplicate content

Return only the meta description without quotes.
```

## Static Fix Templates (Used when AI is unavailable)

### Accessibility Fixes
```
// Missing alt attribute
<img src="{src}" alt="Descriptive image text">

// Missing form labels
<label for="input-id">Label Text</label>
<input id="input-id" type="text" name="field">

// Missing ARIA attributes
<button aria-label="Close dialog">×</button>
```

### SEO Fixes
```
// Missing meta description
<meta name="description" content="Page description">

// Missing page title
<title>Page Title</title>

// Missing heading structure
<h1>Main Heading</h1>
<h2>Section Heading</h2>
```

### Security Fixes
```
// Unsafe external links
<a href="external-url" target="_blank" rel="noopener noreferrer">Link</a>

// XSS prevention
// Escape user input before rendering
```

### Performance Fixes
```
// Image optimization
<img src="image.jpg" loading="lazy" alt="Description">

// Resource optimization
<link rel="preload" href="critical.css" as="style">
```