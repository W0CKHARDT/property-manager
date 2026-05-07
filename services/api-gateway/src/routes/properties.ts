import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const router = Router();
const prisma = new PrismaClient();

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

  if (!internalName || !city || !basePrice) {
    return res.status(400).json({ error: 'Campi obbligatori mancanti' });
  }

  try {
    const newProperty = await prisma.properties.create({
      data: {
        id: Math.random().toString(36).substring(2, 15),
        internalName,
        city,
        basePrice: parseFloat(basePrice),
        maxGuests: maxGuests || 2,
        bedrooms: bedrooms || 1,
        bathrooms: bathrooms || 1,
        accountId,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    res.status(201).json(newProperty);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Errore nella creazione' });
  }
});

export { router as propertiesRouter };