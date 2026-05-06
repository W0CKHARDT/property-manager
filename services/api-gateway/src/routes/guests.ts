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

// GET /api/guests/:propertyId
router.get('/:propertyId', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId } = req.params;
  const property = await prisma.properties.findFirst({ where: { id: propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Proprietà non accessibile' });

  const guests = await prisma.property_guests.findMany({
    where: { propertyId },
    orderBy: { checkInDate: 'desc' },
  });
  res.json(guests);
});

// POST /api/guests
router.post('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId, guestName, guestEmail, guestPhone, checkInDate, checkOutDate, notes, totalAmount } = req.body;
  const property = await prisma.properties.findFirst({ where: { id: propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Proprietà non accessibile' });

  const start = new Date(checkInDate);
  const end = new Date(checkOutDate);
  const nights = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24));

  const guest = await prisma.property_guests.create({
    data: {
      id: Math.random().toString(36).substring(2, 15),
      propertyId,
      guestName,
      guestEmail,
      guestPhone,
      checkInDate: start,
      checkOutDate: end,
      nights,
      notes,
      totalAmount,
    },
  });
  res.status(201).json(guest);
});

// DELETE /api/guests/:id
router.delete('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const guest = await prisma.property_guests.findUnique({ where: { id }, include: { property: true } });
  if (!guest) return res.status(404).json({ error: 'Non trovato' });

  const property = await prisma.properties.findFirst({ where: { id: guest.propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  await prisma.property_guests.delete({ where: { id } });
  res.status(204).send();
});

export { router as guestsRouter };