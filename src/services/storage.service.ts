import { randomUUID } from 'node:crypto';
import { assertAdmin } from '@/lib/auth';
import { createPresignedS3Url } from '@/lib/s3-presign';
import {
  SIGNED_URL_EXPIRES_SECONDS,
  getFileExtension,
  isMagicNumberValid,
  validateUploadRequest,
  type UploadKind,
} from '@/lib/storage-validation';
import { prisma } from '@/lib/prisma';
import { auditedAdminAction } from '@/lib/audit-middleware';
import { AUDIT_ACTIONS } from '@/services/audit.service';

type PresignUploadInput = {
  kind: UploadKind;
  fileName: string;
  mimeType: string;
  size: number;
};

type CompleteUploadInput = {
  uploadIntentId: string;
};

function getStorageConfig() {
  const endpoint = process.env.STORAGE_ENDPOINT;
  const region = process.env.STORAGE_REGION;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;

  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new Error('Storage environment variables are not configured');
  }

  return {
    endpoint,
    region,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === 'true',
  };
}

function getBucket(kind: UploadKind) {
  const bucket =
    kind === 'cover' ? process.env.STORAGE_BUCKET_COVERS : process.env.STORAGE_BUCKET_FILES;

  if (!bucket) {
    throw new Error(`Storage bucket for ${kind} uploads is not configured`);
  }

  return bucket;
}

function sanitizeFileName(fileName: string) {
  const extension = getFileExtension(fileName);
  const baseName = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);

  return `${baseName || 'arquivo'}.${extension}`;
}

function buildObjectKey(kind: UploadKind, fileName: string) {
  const today = new Date().toISOString().slice(0, 10);

  return `${kind}/${today}/${randomUUID()}-${sanitizeFileName(fileName)}`;
}

export async function createAdminUploadSignedUrl(input: PresignUploadInput) {
  const user = await assertAdmin();
  const validation = validateUploadRequest(input);

  if (!validation.ok) {
    throw new Error(validation.error ?? 'Arquivo invalido');
  }

  const bucket = getBucket(input.kind);
  const objectKey = buildObjectKey(input.kind, input.fileName);
  const uploadIntent = await prisma.uploadIntent.create({
    data: {
      userId: user.id,
      bucket,
      objectKey,
      kind: input.kind,
      originalName: sanitizeFileName(input.fileName),
      mimeType: input.mimeType,
      size: input.size,
    },
  });
  const signedUrl = createPresignedS3Url(getStorageConfig(), {
    method: 'PUT',
    bucket,
    objectKey,
    expiresIn: SIGNED_URL_EXPIRES_SECONDS,
  });

  return {
    uploadIntentId: uploadIntent.id,
    signedUrl,
    bucket,
    objectKey,
    expiresIn: SIGNED_URL_EXPIRES_SECONDS,
  };
}

async function fetchUploadedObjectHead(bucket: string, objectKey: string) {
  const url = createPresignedS3Url(getStorageConfig(), {
    method: 'HEAD',
    bucket,
    objectKey,
    expiresIn: 60,
  });

  return fetch(url, { method: 'HEAD' });
}

async function fetchUploadedObjectBytes(bucket: string, objectKey: string) {
  const url = createPresignedS3Url(getStorageConfig(), {
    method: 'GET',
    bucket,
    objectKey,
    expiresIn: 60,
  });
  const response = await fetch(url, {
    headers: {
      Range: 'bytes=0-15',
    },
  });

  if (!response.ok) {
    throw new Error('Nao foi possivel validar o arquivo enviado');
  }

  return new Uint8Array(await response.arrayBuffer());
}

export async function completeAdminUpload(input: CompleteUploadInput) {
  const user = await assertAdmin();
  const uploadIntent = await prisma.uploadIntent.findUnique({
    where: { id: input.uploadIntentId },
  });

  if (!uploadIntent || uploadIntent.userId !== user.id || uploadIntent.status !== 'PENDING') {
    throw new Error('Upload invalido');
  }

  const head = await fetchUploadedObjectHead(uploadIntent.bucket, uploadIntent.objectKey);

  if (!head.ok) {
    throw new Error('Arquivo nao encontrado no storage');
  }

  const uploadedSize = Number(head.headers.get('content-length') ?? 0);
  const uploadedMimeType = head.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
  const validation = validateUploadRequest({
    kind: uploadIntent.kind as UploadKind,
    fileName: uploadIntent.originalName,
    mimeType: uploadedMimeType || uploadIntent.mimeType,
    size: uploadedSize,
  });

  if (!validation.ok || uploadedSize !== uploadIntent.size) {
    throw new Error('Arquivo enviado nao corresponde ao upload solicitado');
  }

  const bytes = await fetchUploadedObjectBytes(uploadIntent.bucket, uploadIntent.objectKey);

  if (!isMagicNumberValid(uploadIntent.kind as UploadKind, uploadIntent.mimeType, bytes)) {
    throw new Error('Conteudo real do arquivo nao corresponde ao tipo permitido');
  }

  return auditedAdminAction({
    user,
    action: AUDIT_ACTIONS.FILE_UPLOADED,
    entity: 'upload',
    run: (tx) =>
      tx.uploadIntent.update({
        where: { id: uploadIntent.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      }),
    getEntityId: (completedUpload) => completedUpload.id,
    getMetadata: (completedUpload) => ({
      kind: completedUpload.kind,
      bucket: completedUpload.bucket,
      objectKey: completedUpload.objectKey,
      originalName: completedUpload.originalName,
      mimeType: completedUpload.mimeType,
      size: completedUpload.size,
    }),
  });
}

export async function getSignedMaterialAssetUrl({
  bucket,
  objectKey,
  expiresIn = 300,
}: {
  bucket: string;
  objectKey: string;
  expiresIn?: number;
}) {
  return createPresignedS3Url(getStorageConfig(), {
    method: 'GET',
    bucket,
    objectKey,
    expiresIn: Math.min(expiresIn, SIGNED_URL_EXPIRES_SECONDS),
  });
}
