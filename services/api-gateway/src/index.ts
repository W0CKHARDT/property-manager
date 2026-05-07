import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth';
import { propertiesRouter } from './routes/properties';
//import { availabilityRouter } from './routes/availability';
//import { bookingsRouter } from './routes/bookings';
import { platformAuthRouter } from './routes/platformauth';
import { maintenanceRouter } from './routes/maintenance';
import { guestsRouter } from './routes/guests';
import { exportCalendarRouter } from './routes/exportCalendar';
import jwt from 'jsonwebtoken';
import { importBookingProperties } from './services/bookingImportService';
import { PrismaClient } from '@prisma/client';
// Forza il path del client Prisma per Render
process.env.PRISMA_CLIENT_PATH = '/opt/render/project/src/services/api-gateway/node_modules/@prisma/client';
dotenv.config();

const app = express();
// ... resto del codice
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/properties', propertiesRouter);
//app.use('/api/availability', availabilityRouter);
//app.use('/api/bookings', bookingsRouter);
app.use('/api/platforms', platformAuthRouter);
app.use('/api/maintenance', maintenanceRouter);
app.use('/api/guests', guestsRouter);
app.use('/api/export/calendar', exportCalendarRouter);

app.post('/api/admin/import-booking-properties', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Non autorizzato' });
  const token = authHeader.split(' ')[1];
  const decoded: any = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!);
  
  const result = await importBookingProperties(decoded.accountId);
  res.json(result);
});

// Endpoint di sincronizzazione (mock)
app.post('/api/sync/run', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Non autorizzato' });
  const token = authHeader.split(' ')[1];
  let accountId = '';
  try {
    const decoded: any = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!);
    accountId = decoded.accountId;
  } catch (err) {
    return res.status(401).json({ error: 'Token non valido' });
  }

  console.log(`🔁 Sync avviata per account ${accountId} (mock)`);
  // Qui in futuro chiameremo il vero servizio
  res.json({ ok: true, message: 'Sync mock eseguita' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});