import { NextResponse } from 'next/server';

export async function GET(request) {
  // In production, you might want to derive this differently per session/user
  const key = process.env.E2E_ENCRYPTION_KEY;
  
  if (!key) {
    return NextResponse.json(
      { error: 'Encryption not configured' },
      { status: 500 }
    );
  }
  
  return NextResponse.json({ key });
}
