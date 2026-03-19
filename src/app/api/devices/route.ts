import { NextResponse } from 'next/server';

import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const devices = await prisma.device.findMany({
    where: { userId: user.id },
    orderBy: [{ lastSync: 'desc' }, { createdAt: 'desc' }],
    include: {
      _count: {
        select: { tabs: true },
      },
    },
  });

  return NextResponse.json({
    devices: devices.map((device) => ({
      id: device.id,
      name: device.name,
      lastSync: device.lastSync?.toISOString() ?? null,
      tabCount: device._count.tabs,
    })),
  });
}
