import { NextResponse } from 'next/server';

import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: Request,
  context: { params: Promise<{ deviceId: string }> },
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { deviceId } = await context.params;

  const device = await prisma.device.findUnique({
    where: { id: deviceId },
    select: { id: true, userId: true },
  });

  if (!device || device.userId !== user.id) {
    return NextResponse.json({ error: 'Device not found.' }, { status: 404 });
  }

  await prisma.tab.deleteMany({ where: { deviceId } });

  return NextResponse.json({ success: true });
}
