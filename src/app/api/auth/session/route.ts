import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { authenticated: false },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        name: user.name,
        email: user.email,
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
