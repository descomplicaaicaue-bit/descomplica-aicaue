const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s().-]{8,20}$/;
const TRACKING_FIELDS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;
const ALLOWED_PAYLOAD_FIELDS = new Set([
  'name',
  'email',
  'phone',
  'origin',
  'referrer',
  'companyWebsite',
  'website',
  ...TRACKING_FIELDS,
]);

export type LeadInput = {
  name: string;
  email: string;
  phone?: string;
  origin?: string;
  referrer?: string;
  userAgent?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
};

type RawLeadPayload = Record<string, unknown>;

function asString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function normalizeSpaces(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function limit(value: string, maxLength: number) {
  return value.slice(0, maxLength);
}

function normalizeOptional(value: unknown, maxLength: number) {
  const normalized = limit(normalizeSpaces(asString(value)), maxLength);

  return normalized || undefined;
}

function normalizeEmail(value: unknown) {
  return limit(normalizeSpaces(asString(value)).toLowerCase(), 254);
}

function normalizePhone(value: unknown) {
  const normalized = normalizeOptional(value, 20);

  if (!normalized) {
    return undefined;
  }

  return normalized.replace(/[^\d+().\s-]/g, '');
}

function getTrackingValue(payload: RawLeadPayload, searchParams: URLSearchParams, key: string) {
  return normalizeOptional(searchParams.get(key) ?? payload[key], 120);
}

export function parseLeadPayload(
  payload: RawLeadPayload,
  searchParams: URLSearchParams,
  headers: Headers,
) {
  const hasUnexpectedFields = Object.keys(payload).some(
    (field) => !ALLOWED_PAYLOAD_FIELDS.has(field),
  );

  if (hasUnexpectedFields) {
    return { data: null, error: 'Payload invalido' };
  }

  const honeypot = normalizeOptional(payload.companyWebsite ?? payload.website, 120);

  if (honeypot) {
    return { data: null, error: 'Invalid payload' };
  }

  const name = normalizeOptional(payload.name, 80);
  const email = normalizeEmail(payload.email);
  const phone = normalizePhone(payload.phone);

  if (!name || name.length < 2) {
    return { data: null, error: 'Nome invalido' };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { data: null, error: 'Email invalido' };
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    return { data: null, error: 'Telefone invalido' };
  }

  const data: LeadInput = {
    name,
    email,
    phone,
    origin:
      normalizeOptional(payload.origin, 160) ??
      normalizeOptional(headers.get('origin'), 160) ??
      'direct',
    referrer:
      normalizeOptional(payload.referrer, 500) ??
      normalizeOptional(headers.get('referer'), 500),
    userAgent: normalizeOptional(headers.get('user-agent'), 500),
    utmSource: getTrackingValue(payload, searchParams, TRACKING_FIELDS[0]),
    utmMedium: getTrackingValue(payload, searchParams, TRACKING_FIELDS[1]),
    utmCampaign: getTrackingValue(payload, searchParams, TRACKING_FIELDS[2]),
    utmContent: getTrackingValue(payload, searchParams, TRACKING_FIELDS[3]),
    utmTerm: getTrackingValue(payload, searchParams, TRACKING_FIELDS[4]),
  };

  return { data, error: null };
}
