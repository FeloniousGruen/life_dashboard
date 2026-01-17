import { NextRequest, NextResponse } from 'next/server';
import { getTokensFromCode, getUserEmail } from '@/lib/gmail/oauth';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  // Handle OAuth errors
  if (error) {
    console.error('OAuth error:', error);
    return NextResponse.redirect(new URL('/bills?error=oauth_denied', request.url));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/bills?error=no_code', request.url));
  }

  try {
    // Exchange code for tokens
    const tokens = await getTokensFromCode(code);

    // Get user email
    const email = await getUserEmail(tokens.access_token);

    // Store connection in database (upsert to handle reconnection)
    await prisma.gmailConnection.upsert({
      where: { email },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: new Date(tokens.expiry_date),
        updatedAt: new Date(),
      },
      create: {
        email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: new Date(tokens.expiry_date),
      },
    });

    return NextResponse.redirect(new URL('/bills?gmail=connected', request.url));
  } catch (error) {
    console.error('Failed to complete OAuth:', error);
    return NextResponse.redirect(new URL('/bills?error=oauth_failed', request.url));
  }
}
