export type UploadKind = 'cover' | 'file';

export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
export const SIGNED_URL_EXPIRES_SECONDS = 300;

const BLOCKED_EXTENSIONS = new Set(['exe', 'bat', 'cmd', 'js', 'apk', 'dll', 'zip', 'rar']);
const ALLOWED_BY_KIND = {
  cover: {
    extensions: new Set(['jpg', 'jpeg', 'png', 'webp']),
    mimeTypes: new Set(['image/jpeg', 'image/png', 'image/webp']),
    maxSize: MAX_COVER_SIZE_BYTES,
  },
  file: {
    extensions: new Set(['pdf']),
    mimeTypes: new Set(['application/pdf']),
    maxSize: MAX_FILE_SIZE_BYTES,
  },
} satisfies Record<
  UploadKind,
  {
    extensions: Set<string>;
    mimeTypes: Set<string>;
    maxSize: number;
  }
>;

export function getFileExtension(fileName: string) {
  const extension = fileName.split('.').pop()?.trim().toLowerCase() ?? '';

  return extension;
}

export function validateUploadRequest({
  kind,
  fileName,
  mimeType,
  size,
}: {
  kind: UploadKind;
  fileName: string;
  mimeType: string;
  size: number;
}) {
  const extension = getFileExtension(fileName);
  const rules = ALLOWED_BY_KIND[kind];

  if (!extension || BLOCKED_EXTENSIONS.has(extension)) {
    return { ok: false, error: 'Extensao bloqueada' };
  }

  if (!rules.extensions.has(extension)) {
    return { ok: false, error: 'Extensao nao permitida' };
  }

  if (!rules.mimeTypes.has(mimeType)) {
    return { ok: false, error: 'Tipo de arquivo nao permitido' };
  }

  if (!Number.isFinite(size) || size <= 0 || size > rules.maxSize) {
    return { ok: false, error: 'Tamanho de arquivo invalido' };
  }

  return { ok: true, error: null };
}

export function isMagicNumberValid(kind: UploadKind, mimeType: string, bytes: Uint8Array) {
  if (kind === 'file') {
    return (
      mimeType === 'application/pdf' &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }

  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }

  return false;
}
