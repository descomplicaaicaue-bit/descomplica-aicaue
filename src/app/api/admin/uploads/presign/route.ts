import { NextResponse, type NextRequest } from 'next/server';
import { authErrorResponse, isAuthError } from '@/lib/api-auth';
import { parseJsonPayload } from '@/lib/material-validation';
import { createAdminUploadSignedUrl } from '@/services/storage.service';

export async function POST(request: NextRequest) {
  try {
    const payload = await parseJsonPayload(request);

    if (
      !payload ||
      (payload.kind !== 'cover' && payload.kind !== 'file') ||
      typeof payload.fileName !== 'string' ||
      typeof payload.mimeType !== 'string' ||
      typeof payload.size !== 'number'
    ) {
      return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
    }

    const upload = await createAdminUploadSignedUrl({
      kind: payload.kind,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      size: payload.size,
    });

    return NextResponse.json(
      { upload },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (error) {
    if (isAuthError(error)) {
      return authErrorResponse(error);
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: 'Erro inesperado' }, { status: 500 });
  }
}
