import { NextRequest, NextResponse } from 'next/server';
import { getAuthUrl } from '@/lib/gmail/oauth';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authUrl = getAuthUrl();
    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error('Failed to generate auth URL:', error);
    return NextResponse.redirect(new URL('/bills?error=oauth_config', request.url));
  }
}
