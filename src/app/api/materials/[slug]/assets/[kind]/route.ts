import { NextResponse } from 'next/server';
import { getPublicMaterialAssetBySlug } from '@/services/materials.service';
import { getSignedMaterialAssetUrl } from '@/services/storage.service';

type RouteContext = {
  params: {
    slug: string;
    kind: string;
  };
};

export async function GET(_request: Request, { params }: RouteContext) {
  if (params.kind !== 'cover' && params.kind !== 'file') {
    return NextResponse.json({ error: 'Asset invalido' }, { status: 400 });
  }

  const asset = await getPublicMaterialAssetBySlug(params.slug, params.kind);

  if (!asset) {
    return NextResponse.json({ error: 'Asset nao encontrado' }, { status: 404 });
  }

  const signedUrl = await getSignedMaterialAssetUrl({
    bucket: asset.bucket,
    objectKey: asset.objectKey,
  });

  const response = NextResponse.redirect(signedUrl);

  response.headers.set('Cache-Control', 'private, no-store');

  return response;
}
