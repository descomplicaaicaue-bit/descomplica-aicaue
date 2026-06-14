import { NextResponse, type NextRequest } from 'next/server';
import { authErrorResponse, isAuthError } from '@/lib/api-auth';
import { parseJsonPayload } from '@/lib/material-validation';
import { completeAdminUpload } from '@/services/storage.service';

export async function POST(request: NextRequest) {
  try {
    const payload = await parseJsonPayload(request);

    if (!payload || typeof payload.uploadIntentId !== 'string') {
      return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
    }

    const upload = await completeAdminUpload({
      uploadIntentId: payload.uploadIntentId,
    });

    return NextResponse.json(
      {
        upload: {
          id: upload.id,
          kind: upload.kind,
          fileName: upload.originalName,
          mimeType: upload.mimeType,
          size: upload.size,
          status: upload.status,
        },
      },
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
