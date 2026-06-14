import { logger } from '@/lib/logger';

export function captureException(error: unknown, context: Record<string, unknown> = {}) {
  logger.error('Unhandled exception captured', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    ...context,
  });

  // Sentry can be initialized here later without changing call sites.
}
