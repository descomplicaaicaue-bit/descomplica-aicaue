const requiredVariables = [
  'DATABASE_URL',
  'AUTH_SECRET',
  'NEXT_PUBLIC_SITE_URL',
  'STORAGE_ENDPOINT',
  'STORAGE_REGION',
  'STORAGE_ACCESS_KEY_ID',
  'STORAGE_SECRET_ACCESS_KEY',
  'STORAGE_BUCKET_COVERS',
  'STORAGE_BUCKET_FILES',
];

const errors = [];

for (const variableName of requiredVariables) {
  if (!process.env[variableName]) {
    errors.push(`Missing ${variableName}`);
  }
}

if ((process.env.AUTH_SECRET ?? '').length < 32) {
  errors.push('AUTH_SECRET must have at least 32 characters');
}

if (process.env.NEXT_PUBLIC_SITE_URL) {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL);

    if (url.protocol !== 'https:') {
      errors.push('NEXT_PUBLIC_SITE_URL must use HTTPS in production');
    }

    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      errors.push('NEXT_PUBLIC_SITE_URL cannot point to localhost in production');
    }
  } catch {
    errors.push('NEXT_PUBLIC_SITE_URL must be a valid URL');
  }
}

if (process.env.SEED_ADMIN_PASSWORD === 'troque-esta-senha') {
  errors.push('SEED_ADMIN_PASSWORD is still using the example value');
}

if (process.env.STORAGE_BUCKET_COVERS === process.env.STORAGE_BUCKET_FILES) {
  errors.push('STORAGE_BUCKET_COVERS and STORAGE_BUCKET_FILES must be different buckets');
}

if (errors.length > 0) {
  console.error('Production environment check failed:');

  for (const error of errors) {
    console.error(`- ${error}`);
  }

  process.exit(1);
}

console.info('Production environment check passed.');
