import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { renameDeviceSchema } from '@/lib/validators';

async function ensureOwnedDevice(deviceId: string, userId: number) {
  const device = await prisma.device.findUnique({
    where: { id: deviceId },
    select: { id: true, userId: true },
  });

  if (!device || device.userId !== userId) {
    return null;
  }

  return device;
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ deviceId: string }> },
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { deviceId } = await context.params;
  const device = await ensureOwnedDevice(deviceId, user.id);
  if (!device) {
    return NextResponse.json({ error: 'Device not found.' }, { status: 404 });
  }

  try {
    const body = renameDeviceSchema.parse(await request.json());

    await prisma.device.update({
      where: { id: deviceId },
      data: { name: body.name },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid rename payload.', details: error.issues }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to rename device.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ deviceId: string }> },
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { deviceId } = await context.params;
  const device = await ensureOwnedDevice(deviceId, user.id);
  if (!device) {
    return NextResponse.json({ error: 'Device not found.' }, { status: 404 });
  }

  await prisma.device.delete({ where: { id: deviceId } });

  return NextResponse.json({ success: true });
}
