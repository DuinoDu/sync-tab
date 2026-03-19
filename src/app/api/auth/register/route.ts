import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { generateApiToken, hashPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validators';

export async function POST(request: Request) {
  try {
    const body = registerSchema.parse(await request.json());

    const user = await prisma.user.create({
      data: {
        email: body.email.toLowerCase(),
        password: await hashPassword(body.password),
        apiToken: generateApiToken(),
      },
      select: {
        id: true,
        apiToken: true,
      },
    });

    return NextResponse.json({ apiToken: user.apiToken, userId: user.id }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'Email already registered.' }, { status: 409 });
    }

    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid registration payload.', details: error.issues }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to register user.' }, { status: 500 });
  }
}
