import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/export/calendar/:propertyId.ics
router.get('/:propertyId.ics', async (req, res) => {
  const { propertyId } = req.params;

  // Prendi tutti i blocchi BOOKED per questa proprietà
  const blocks = await prisma.availability_blocks.findMany({
    where: {
      propertyId,
      status: 'BOOKED',
    },
    select: {
      startDate: true,
      endDate: true,
      notes: true,
    },
  });

  // Genera il file iCal
  let icalContent = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Property Manager//IT\n';
  for (const block of blocks) {
    const start = block.startDate.toISOString().replace(/[-:]/g, '').split('.')[0];
    const end = block.endDate.toISOString().replace(/[-:]/g, '').split('.')[0];
    icalContent += `BEGIN:VEVENT\nUID:${propertyId}-${start}@property-manager\nDTSTART:${start}\nDTEND:${end}\nSUMMARY:Occupato\nEND:VEVENT\n`;
  }
  icalContent += 'END:VCALENDAR';

  res.setHeader('Content-Type', 'text/calendar');
  res.send(icalContent);
});

export { router as exportCalendarRouter };