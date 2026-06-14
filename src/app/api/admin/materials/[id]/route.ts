import { NextResponse, type NextRequest } from 'next/server';
import { authErrorResponse } from '@/lib/api-auth';
import { parseJsonPayload, parseMaterialAdminInput } from '@/lib/material-validation';
import { deleteMaterialForAdmin, updateMaterialForAdmin } from '@/services/materials.service';

type RouteContext = {
  params: {
    id: string;
  };
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const payload = await parseJsonPayload(request);

    if (!payload) {
      return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
    }

    const parsed = parseMaterialAdminInput(payload);

    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const material = await updateMaterialForAdmin(params.id, parsed.data);

    return NextResponse.json({
      material: {
        id: material.id,
        title: material.title,
        slug: material.slug,
      },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const material = await deleteMaterialForAdmin(params.id);

    return NextResponse.json({
      material: {
        id: material.id,
        title: material.title,
        slug: material.slug,
      },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}
