import { PrismaClient } from '@prisma/client';
import { ICalendarProvider } from './providers/ICalendarProvider';
import { IcalProvider } from './providers/IcalProvider';

const prisma = new PrismaClient();
let provider: ICalendarProvider = new IcalProvider();

export async function syncPropertyCalendar(propertyId: string, icalUrl: string) {
  console.log(`🔁 Starting sync for property ${propertyId}`);
  const blocks = await provider.fetchAvailability(propertyId, icalUrl);
  for (const block of blocks) {
    await prisma.availability_blocks.upsert({
      where: {
        propertyId_startDate: {
          propertyId,
          startDate: block.startDate,
        },
      },
      update: {
        endDate: block.endDate,
        status: block.status,
        notes: block.notes,
      },
      create: {
        id: Math.random().toString(36).substring(2, 15),
        propertyId,
        startDate: block.startDate,
        endDate: block.endDate,
        status: block.status,
        source: block.source,
        notes: block.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }
  console.log(`✅ Sync completed for property ${propertyId}`);
}