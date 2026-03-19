import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { applyCorsHeaders, jsonError } from '@/lib/cors';

const protectedPrefixes = ['/api/tabs', '/api/devices'];

export function proxy(request: NextRequest) {
  const origin = request.headers.get('origin');
  const isApiRoute = request.nextUrl.pathname.startsWith('/api/');

  if (!isApiRoute) {
    return NextResponse.next();
  }

  if (request.method === 'OPTIONS') {
    const response = new NextResponse(null, { status: 204 });
    applyCorsHeaders(response.headers, origin);
    return response;
  }

  const needsAuth = protectedPrefixes.some((prefix) =>
    request.nextUrl.pathname.startsWith(prefix),
  );

  if (needsAuth && !request.headers.get('authorization')) {
    return jsonError('Missing Authorization header.', 401, origin);
  }

  const response = NextResponse.next();
  applyCorsHeaders(response.headers, origin);
  return response;
}

export const config = {
  matcher: ['/api/:path*'],
};
