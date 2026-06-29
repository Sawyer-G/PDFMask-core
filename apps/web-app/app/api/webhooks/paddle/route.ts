import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error:
        'Commercial module not available. Configure web-app-commercial and COMMERCIAL_MODULE_ENABLED=true for Paddle webhooks.',
    },
    { status: 503 },
  );
}
