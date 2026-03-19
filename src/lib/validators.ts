import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  deviceName: z.string().trim().min(1).max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const tabInfoSchema = z.object({
  url: z.string().min(1),
  title: z.string().optional(),
  faviconUrl: z.string().optional(),
  pinned: z.boolean().default(false),
  windowId: z.number().int().optional(),
  tabIndex: z.number().int().optional(),
});

export const pushTabsSchema = z.object({
  deviceId: z.string().trim().min(1).max(191),
  deviceName: z.string().trim().min(1).max(100),
  tabs: z.array(tabInfoSchema),
});

export const renameDeviceSchema = z.object({
  name: z.string().trim().min(1).max(100),
});
