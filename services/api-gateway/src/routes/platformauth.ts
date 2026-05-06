import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const router = Router();
const prisma = new PrismaClient();

// Funzione che estrae l'ID dell'account dal token JWT (lo stesso che usi per il login)
function getAccountIdFromToken(req: any): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.split(' ')[1];
  try {
    const decoded: any = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!);
    return decoded.accountId;
  } catch {
    return null;
  }
}

// ------------------------- AIRBNB (MOCK) -------------------------
router.get('/airbnb/auth', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const fakeToken = 'mock_airbnb_token_' + Date.now();
  await prisma.platform_auths.upsert({
    where: { accountId_platform: { accountId, platform: 'AIRBNB' } },
    update: { accessToken: fakeToken, isActive: true },
    create: {
      id: Math.random().toString(36).substring(2, 15),
      accountId,
      platform: 'AIRBNB',
      accessToken: fakeToken,
      isActive: true,
    },
  });
  res.json({ success: true, message: 'Connessione Airbnb simulata', token: fakeToken });
});

router.get('/airbnb/status', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });
  const auth = await prisma.platform_auths.findUnique({
    where: { accountId_platform: { accountId, platform: 'AIRBNB' } },
  });
  res.json({ connected: !!auth && auth.isActive, lastSyncAt: auth?.lastSyncAt });
});

// ------------------------- BOOKING.COM (REALE) -------------------------
router.get('/booking/auth', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  // Prende apiKey e apiSecret dalla URL (query string)
  const { apiKey, apiSecret } = req.query;
  if (!apiKey || !apiSecret) {
    return res.status(400).json({ error: 'apiKey e apiSecret sono richiesti' });
  }

  // Salva le chiavi nel database
  await prisma.platform_auths.upsert({
    where: { accountId_platform: { accountId, platform: 'BOOKING' } },
    update: {
      apiKey: apiKey as string,
      apiSecret: apiSecret as string,
      isActive: true,
    },
    create: {
      id: Math.random().toString(36).substring(2, 15),
      accountId,
      platform: 'BOOKING',
      apiKey: apiKey as string,
      apiSecret: apiSecret as string,
      accessToken: 'tempo_token_for_booking',
      isActive: true,
    },
  });
  res.json({ success: true, message: 'Connessione Booking.com salvata' });
});

router.get('/booking/status', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });
  const auth = await prisma.platform_auths.findUnique({
    where: { accountId_platform: { accountId, platform: 'BOOKING' } },
  });
  res.json({
    connected: !!auth && auth.isActive,
    hasApiKey: !!auth?.apiKey,
    lastSyncAt: auth?.lastSyncAt,
  });
});

export { router as platformAuthRouter };