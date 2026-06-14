import { NextResponse, type NextRequest } from 'next/server';
import { authErrorResponse } from '@/lib/api-auth';
import { parseJsonPayload, parseMaterialAdminInput } from '@/lib/material-validation';
import { createMaterialForAdmin } from '@/services/materials.service';

export async function POST(request: NextRequest) {
  try {
    const payload = await parseJsonPayload(request);

    if (!payload) {
      return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
    }

    const parsed = parseMaterialAdminInput(payload);

    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const material = await createMaterialForAdmin(parsed.data);

    return NextResponse.json(
      {
        material: {
          id: material.id,
          title: material.title,
          slug: material.slug,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
