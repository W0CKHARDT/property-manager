import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { syncPropertyCalendar } from '../../../../packages/sync-engine/src/syncService';

const router = Router();
const prisma = new PrismaClient();

// Estrae l'accountId dal token JWT
const getAccountIdFromToken = (req: any): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.split(' ')[1];
  try {
    const decoded: any = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!);
    return decoded.accountId;
  } catch {
    return null;
  }
};

// GET /api/properties
router.get('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  try {
    const properties = await prisma.properties.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Errore nel caricamento delle proprietà' });
  }
});

// POST /api/properties
router.post('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { internalName, city, basePrice, maxGuests, bedrooms, bathrooms } = req.body;

  // Validazione base
  if (!internalName || !city || basePrice === undefined) {
    return res.status(400).json({ error: 'Campi obbligatori mancanti: internalName, city, basePrice' });
  }

  try {
    const newProperty = await prisma.properties.create({
      data: {
        id: randomBytes(16).toString('hex'),
        internalName: String(internalName),
        city: String(city),
        basePrice: Number(basePrice),
        maxGuests: Number(maxGuests) || 2,
        bedrooms: Number(bedrooms) || 1,
        bathrooms: Number(bathrooms) || 1,
        accountId,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    res.status(201).json(newProperty);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Errore nella creazione della proprietà' });
  }
});

router.post('/:id/sync-ical', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const property = await prisma.properties.findFirst({
    where: { id, accountId },
  });
  if (!property) return res.status(404).json({ error: 'Proprietà non trovata' });
  if (!property.icalUrl) return res.status(400).json({ error: 'URL iCal non configurato' });
  syncPropertyCalendar(property.id, property.icalUrl).catch(console.error);

  res.json({ success: true, message: 'Sincronizzazione avviata in background' });
});
// GET /api/properties/:id
router.get('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const property = await prisma.properties.findFirst({
    where: { id, accountId },
  });
  if (!property) return res.status(404).json({ error: 'Proprietà non trovata' });
  res.json(property);
});


export { router as propertiesRouter };