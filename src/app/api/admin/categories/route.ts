import { NextResponse, type NextRequest } from 'next/server';
import { authErrorResponse } from '@/lib/api-auth';
import { parseJsonPayload } from '@/lib/material-validation';
import { createCategoryForAdmin } from '@/services/categories.service';

export async function POST(request: NextRequest) {
  try {
    const payload = await parseJsonPayload(request);

    if (!payload || typeof payload.name !== 'string') {
      return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
    }

    const category = await createCategoryForAdmin(payload.name);

    return NextResponse.json(
      {
        category: {
          id: category.id,
          name: category.name,
          slug: category.slug,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
