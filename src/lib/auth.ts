import { randomBytes } from 'node:crypto';

import bcrypt from 'bcryptjs';
import type { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function generateApiToken() {
  return randomBytes(32).toString('hex');
}

export function getBearerToken(request: Request | NextRequest) {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) {
    return null;
  }

  const token = header.slice(7).trim();
  return token || null;
}

export async function getUserFromRequest(request: Request | NextRequest) {
  const token = getBearerToken(request);

  if (!token) {
    return null;
  }

  return prisma.user.findUnique({
    where: { apiToken: token },
    select: {
      id: true,
      email: true,
      apiToken: true,
      createdAt: true,
    },
  });
}
