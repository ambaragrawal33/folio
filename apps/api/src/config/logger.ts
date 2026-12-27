import pino from 'pino';
import type { DestinationStream } from 'pino';
export function createLogger(level: string, destination?: DestinationStream) {
  return pino(
    {
      level,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers["transaction-preview"]',
          'req.headers["x-folio-job-signature"]',
          'res.headers["set-cookie"]',
          'password',
          'token',
          'receipt',
          'secret',
          'apiKey',
          'authorization',
          'UPSTOX_ANALYTICS_TOKEN',
          '*.UPSTOX_ANALYTICS_TOKEN',
          'COINGECKO_DEMO_KEY',
          '*.COINGECKO_DEMO_KEY',
          'cookie',
          '*.password',
          '*.token',
          '*.receipt',
          '*.secret',
          '*.apiKey',
        ],
        censor: '[REDACTED]',
      },
    },
    destination,
  );
}
