import { NextResponse } from 'next/server';

export function applyCorsHeaders(headers: Headers, origin?: string | null) {
  headers.set('Access-Control-Allow-Origin', origin || '*');
  headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  headers.set('Access-Control-Max-Age', '86400');
}

export function jsonError(message: string, status: number, origin?: string | null) {
  const response = NextResponse.json({ error: message }, { status });
  applyCorsHeaders(response.headers, origin);
  return response;
}
