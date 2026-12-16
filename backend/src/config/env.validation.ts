const PLACEHOLDER_PREFIXES = ['change-me', 'replace-with'];

/**
 * Fails fast on boot when required environment variables are missing or
 * still point to the example placeholders from .env.example.
 */
export function validateEnv(config: Record<string, unknown>) {
  const errors: string[] = [];

  const secret = typeof config.JWT_ACCESS_SECRET === 'string' ? config.JWT_ACCESS_SECRET.trim() : '';
  if (!secret) {
    errors.push('JWT_ACCESS_SECRET must be set');
  } else if (secret.length < 32) {
    errors.push('JWT_ACCESS_SECRET must be at least 32 characters long');
  } else if (PLACEHOLDER_PREFIXES.some((prefix) => secret.toLowerCase().startsWith(prefix))) {
    errors.push('JWT_ACCESS_SECRET still uses an example placeholder value');
  }

  if (typeof config.DATABASE_URL !== 'string' || !config.DATABASE_URL.trim()) {
    errors.push('DATABASE_URL must be set');
  }

  const port = config.PORT === undefined || config.PORT === '' ? 4000 : Number(config.PORT);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    errors.push('PORT must be an integer between 1 and 65535');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n- ${errors.join('\n- ')}`);
  }

  return { ...config, PORT: port };
}
