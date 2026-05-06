import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { syncPropertyCalendar } from '@property-manager/sync-engine';
const prisma = new PrismaClient();

// Ogni ora (minuto 0)
cron.schedule('0 * * * *', async () => {
  console.log('🕐 Avvio sincronizzazione automatica...');
  const properties = await prisma.properties.findMany({
    where: { icalUrl: { not: null } },
  });
  for (const prop of properties) {
    console.log(`🔄 Sincronizzo ${prop.internalName} (${prop.id})`);
    await syncPropertyCalendar(prop.id, prop.icalUrl!).catch(console.error);
  }
  console.log('✅ Sincronizzazione automatica completata');
});

console.log('Sync worker avviato, in attesa...');