import { Router } from 'express';
import * as fs from 'fs-extra';
import * as path from 'path';
import { logger } from '../../config/logger';

const router = Router();

// GET /api/tokens - Get current design tokens
router.get('/', async (_req, res) => {
  try {
    const tokensPath = path.join(process.cwd(), '..', 'design-tokens', 'tokens.json');
    
    if (await fs.pathExists(tokensPath)) {
      const tokens = await fs.readJson(tokensPath);
      res.json(tokens);
    } else {
      res.status(404).json({
        error: 'Design tokens not found',
        message: 'tokens.json file not found in design-tokens directory'
      });
    }
  } catch (error) {
    logger.error('Failed to load design tokens', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    res.status(500).json({
      error: 'Failed to load design tokens',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/tokens/validate - Validate code against design tokens
router.post('/validate', async (req, res) => {
  try {
    const { code, tokens } = req.body;

    if (!code) {
      res.status(400).json({
        error: 'Code is required'
      });
      return;
    }

    // Simple validation - check for hardcoded colors, spacing, etc.
    const violations = [];

    // Check for hardcoded colors
    const colorRegex = /#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgb\(|rgba\(/g;
    const colorMatches = code.match(colorRegex);
    
    if (colorMatches) {
      violations.push({
        type: 'hardcoded-color',
        message: 'Hardcoded colors found. Use design tokens instead.',
        matches: colorMatches,
        severity: 'warning'
      });
    }

    // Check for hardcoded spacing
    const spacingRegex = /\d+px/g;
    const spacingMatches = code.match(spacingRegex);
    
    if (spacingMatches) {
      violations.push({
        type: 'hardcoded-spacing',
        message: 'Hardcoded pixel values found. Use spacing tokens instead.',
        matches: spacingMatches,
        severity: 'info'
      });
    }

    // Check for non-standard font sizes
    const fontSizeRegex = /font-size:\s*(\d+(?:\.\d+)?(?:px|rem|em))/g;
    const fontSizeMatches = [...code.matchAll(fontSizeRegex)];
    
    if (fontSizeMatches.length > 0 && tokens?.typography?.fontSizes) {
      const standardSizes = Object.values(tokens.typography.fontSizes);
      fontSizeMatches.forEach(match => {
        if (!standardSizes.includes(match[1])) {
          violations.push({
            type: 'non-standard-font-size',
            message: `Non-standard font size: ${match[1]}. Use typography tokens instead.`,
            matches: [match[1]],
            severity: 'warning'
          });
        }
      });
    }

    res.json({
      valid: violations.length === 0,
      violations,
      summary: {
        totalViolations: violations.length,
        errors: violations.filter(v => v.severity === 'error').length,
        warnings: violations.filter(v => v.severity === 'warning').length,
        info: violations.filter(v => v.severity === 'info').length
      }
    });

  } catch (error) {
    logger.error('Token validation failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    res.status(500).json({
      error: 'Token validation failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/tokens/schema - Get design token schema
router.get('/schema', (_req, res) => {
  res.json({
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'Design Tokens Schema',
    type: 'object',
    properties: {
      colors: {
        type: 'object',
        patternProperties: {
          '^[a-zA-Z-]+$': {
            type: 'string',
            pattern: '^#[0-9a-fA-F]{6}$|^rgb\\(|^rgba\\(|^transparent$'
          }
        }
      },
      typography: {
        type: 'object',
        properties: {
          fontFamilies: {
            type: 'array',
            items: { type: 'string' }
          },
          fontSizes: {
            type: 'object',
            patternProperties: {
              '^[a-zA-Z0-9-]+$': {
                type: 'string',
                pattern: '^\\d+(\\.\\d+)?(rem|em|px)$'
              }
            }
          }
        }
      },
      spacing: {
        type: 'object',
        patternProperties: {
          '^[a-zA-Z0-9-]+$': {
            type: 'string',
            pattern: '^\\d+(\\.\\d+)?(rem|em|px)$'
          }
        }
      }
    }
  });
});

export default router;