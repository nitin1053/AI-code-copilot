import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

interface SecurityConfig {
  enablePIIRedaction: boolean;
  enableSecretsRedaction: boolean;
  maxRequestSize: number;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
}

const defaultConfig: SecurityConfig = {
  enablePIIRedaction: true,
  enableSecretsRedaction: true,
  maxRequestSize: 10 * 1024 * 1024, // 10MB
  rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
  rateLimitMaxRequests: 100
};

// PII patterns to redact before sending to AI
const PII_PATTERNS = [
  // Email addresses
  {
    name: 'email',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    replacement: '[EMAIL_REDACTED]'
  },
  // Phone numbers (various formats)
  {
    name: 'phone',
    pattern: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g,
    replacement: '[PHONE_REDACTED]'
  },
  // Social Security Numbers
  {
    name: 'ssn',
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    replacement: '[SSN_REDACTED]'
  },
  // Credit card numbers (basic pattern)
  {
    name: 'creditCard',
    pattern: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
    replacement: '[CARD_REDACTED]'
  },
  // IP addresses
  {
    name: 'ipAddress',
    pattern: /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g,
    replacement: '[IP_REDACTED]'
  }
];

// Secrets patterns to redact
const SECRETS_PATTERNS = [
  // API Keys (common patterns)
  {
    name: 'apiKey',
    pattern: /(?:api[_-]?key|apikey|access[_-]?token|secret[_-]?key)[\s]*[=:]\s*['"]*([a-zA-Z0-9_\-]{20,})['"]*\b/gi,
    replacement: (match: string) => match.replace(/[a-zA-Z0-9_\-]{20,}/, '[API_KEY_REDACTED]')
  },
  // AWS Access Keys
  {
    name: 'awsAccessKey',
    pattern: /AKIA[0-9A-Z]{16}/g,
    replacement: '[AWS_ACCESS_KEY_REDACTED]'
  },
  // AWS Secret Keys
  {
    name: 'awsSecretKey',
    pattern: /[A-Za-z0-9/+=]{40}/g,
    replacement: '[AWS_SECRET_KEY_REDACTED]'
  },
  // JWT tokens
  {
    name: 'jwtToken',
    pattern: /eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*/g,
    replacement: '[JWT_TOKEN_REDACTED]'
  },
  // Private keys
  {
    name: 'privateKey',
    pattern: /-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----/g,
    replacement: '[PRIVATE_KEY_REDACTED]'
  },
  // Database connection strings
  {
    name: 'dbConnection',
    pattern: /(mongodb|mysql|postgresql|postgres):\/\/[^\s]*/gi,
    replacement: '[DB_CONNECTION_REDACTED]'
  },
  // Generic secrets in environment variables
  {
    name: 'envSecret',
    pattern: /(?:password|secret|token|key|api)[\s]*[=:]\s*['"]*([^'"\s]{8,})['"]*\b/gi,
    replacement: (match: string) => match.replace(/[^'"\s]{8,}/, '[SECRET_REDACTED]')
  }
];

// Simple rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Redact PII and sensitive information from text
 */
export function redactSensitiveData(text: string, config: Partial<SecurityConfig> = {}): {
  redactedText: string;
  redactedCount: number;
  redactedTypes: string[];
} {
  const finalConfig = { ...defaultConfig, ...config };
  let redactedText = text;
  let redactedCount = 0;
  const redactedTypes: string[] = [];

  try {
    // Redact PII if enabled
    if (finalConfig.enablePIIRedaction) {
      for (const pattern of PII_PATTERNS) {
        const matches = redactedText.match(pattern.pattern);
        if (matches && matches.length > 0) {
          redactedText = redactedText.replace(pattern.pattern, pattern.replacement);
          redactedCount += matches.length;
          redactedTypes.push(pattern.name);
        }
      }
    }

    // Redact secrets if enabled
    if (finalConfig.enableSecretsRedaction) {
      for (const pattern of SECRETS_PATTERNS) {
        const matches = redactedText.match(pattern.pattern);
        if (matches && matches.length > 0) {
          if (typeof pattern.replacement === 'function') {
            redactedText = redactedText.replace(pattern.pattern, pattern.replacement);
          } else {
            redactedText = redactedText.replace(pattern.pattern, pattern.replacement);
          }
          redactedCount += matches.length;
          redactedTypes.push(pattern.name);
        }
      }
    }

    if (redactedCount > 0) {
      logger.info('Redacted sensitive data', {
        redactedCount,
        redactedTypes,
        originalLength: text.length,
        redactedLength: redactedText.length
      });
    }

    return {
      redactedText,
      redactedCount,
      redactedTypes
    };
  } catch (error) {
    logger.error('Error during data redaction', { error });
    return {
      redactedText: '[REDACTION_ERROR]',
      redactedCount: 0,
      redactedTypes: ['error']
    };
  }
}

/**
 * Middleware to redact sensitive data from request bodies
 */
export function redactionMiddleware(config: Partial<SecurityConfig> = {}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Check request size
      const contentLength = parseInt(req.get('content-length') || '0');
      if (contentLength > (config.maxRequestSize || defaultConfig.maxRequestSize)) {
        res.status(413).json({
          error: 'Request too large',
          maxSize: config.maxRequestSize || defaultConfig.maxRequestSize
        });
        return;
      }

      // Redact sensitive data from request body
      if (req.body && typeof req.body === 'object') {
        const processedBody = JSON.parse(JSON.stringify(req.body));
        
        // Recursively process all string fields in the request body
        const processObject = (obj: any): void => {
          for (const key in obj) {
            if (typeof obj[key] === 'string') {
              const result = redactSensitiveData(obj[key], config);
              obj[key] = result.redactedText;
              
              // Log redaction if any occurred
              if (result.redactedCount > 0) {
                logger.warn('Redacted sensitive data from request', {
                  field: key,
                  redactedCount: result.redactedCount,
                  redactedTypes: result.redactedTypes,
                  userAgent: req.get('user-agent'),
                  ip: req.ip
                });
              }
            } else if (typeof obj[key] === 'object' && obj[key] !== null) {
              processObject(obj[key]);
            }
          }
        };

        processObject(processedBody);
        req.body = processedBody;
      }

      next();
    } catch (error) {
      logger.error('Error in redaction middleware', { error });
      res.status(500).json({
        error: 'Security processing failed'
      });
      return;
    }
  };
}

/**
 * Simple rate limiting middleware
 */
export function rateLimitMiddleware(config: Partial<SecurityConfig> = {}) {
  const finalConfig = { ...defaultConfig, ...config };

  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - finalConfig.rateLimitWindowMs;

    // Clean up old entries
    for (const [ip, data] of rateLimitStore.entries()) {
      if (data.resetTime < windowStart) {
        rateLimitStore.delete(ip);
      }
    }

    // Check current rate limit
    const clientData = rateLimitStore.get(clientIp);
    
    if (!clientData) {
      // First request from this IP
      rateLimitStore.set(clientIp, {
        count: 1,
        resetTime: now + finalConfig.rateLimitWindowMs
      });
    } else {
      // Existing client
      if (clientData.count >= finalConfig.rateLimitMaxRequests) {
        const resetIn = Math.ceil((clientData.resetTime - now) / 1000);
        
        logger.warn('Rate limit exceeded', {
          ip: clientIp,
          count: clientData.count,
          limit: finalConfig.rateLimitMaxRequests,
          resetIn
        });

        res.status(429).json({
          error: 'Too many requests',
          retryAfter: resetIn,
          limit: finalConfig.rateLimitMaxRequests,
          windowMs: finalConfig.rateLimitWindowMs
        });
        return;
      }

      clientData.count++;
    }

    // Add rate limit headers
    const remaining = Math.max(0, finalConfig.rateLimitMaxRequests - (clientData?.count || 1));
    res.set({
      'X-RateLimit-Limit': finalConfig.rateLimitMaxRequests.toString(),
      'X-RateLimit-Remaining': remaining.toString(),
      'X-RateLimit-Reset': new Date(clientData?.resetTime || now + finalConfig.rateLimitWindowMs).toISOString()
    });

    next();
  };
}

/**
 * Security headers middleware
 */
export function securityHeadersMiddleware() {
  return (_req: Request, res: Response, next: NextFunction) => {
    // Security headers
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
    });

    next();
  };
}

/**
 * Comprehensive security middleware
 */
export function securityMiddleware(config: Partial<SecurityConfig> = {}) {
  return [
    securityHeadersMiddleware(),
    rateLimitMiddleware(config),
    redactionMiddleware(config)
  ];
}