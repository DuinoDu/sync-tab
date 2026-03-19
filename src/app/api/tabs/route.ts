import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pushTabsSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const deviceId = searchParams.get('deviceId');

  const devices = await prisma.device.findMany({
    where: {
      userId: user.id,
      ...(deviceId ? { id: deviceId } : {}),
    },
    orderBy: [{ lastSync: 'desc' }, { createdAt: 'desc' }],
    include: {
      tabs: {
        orderBy: [{ windowId: 'asc' }, { tabIndex: 'asc' }, { id: 'asc' }],
      },
    },
  });

  return NextResponse.json({ devices });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = pushTabsSchema.parse(await request.json());

    const existingDevice = await prisma.device.findUnique({
      where: { id: body.deviceId },
      select: { userId: true },
    });

    if (existingDevice && existingDevice.userId !== user.id) {
      return NextResponse.json({ error: 'Device already belongs to another user.' }, { status: 403 });
    }

    const syncedAt = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.device.upsert({
        where: { id: body.deviceId },
        create: {
          id: body.deviceId,
          userId: user.id,
          name: body.deviceName,
          lastSync: syncedAt,
        },
        update: {
          name: body.deviceName,
          lastSync: syncedAt,
        },
      });

      await tx.tab.deleteMany({ where: { deviceId: body.deviceId } });

      if (body.tabs.length > 0) {
        await tx.tab.createMany({
          data: body.tabs.map((tab) => ({
            deviceId: body.deviceId,
            url: tab.url,
            title: tab.title,
            faviconUrl: tab.faviconUrl,
            pinned: tab.pinned,
            windowId: tab.windowId,
            tabIndex: tab.tabIndex,
            syncedAt,
          })),
        });
      }
    });

    return NextResponse.json({ success: true, tabCount: body.tabs.length });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid tabs payload.', details: error.issues }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to sync tabs.' }, { status: 500 });
  }
}
