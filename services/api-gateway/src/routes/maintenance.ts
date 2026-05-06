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

// GET /api/maintenance/:propertyId
router.get('/:propertyId', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId } = req.params;
  const property = await prisma.properties.findFirst({ where: { id: propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Proprietà non accessibile' });

  const contacts = await prisma.maintenance_contacts.findMany({
    where: { propertyId },
    orderBy: { isPreferred: 'desc' },
  });
  res.json(contacts);
});

// POST /api/maintenance
router.post('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId, name, phone, email, category, notes, isPreferred } = req.body;
  const property = await prisma.properties.findFirst({ where: { id: propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Proprietà non accessibile' });

  const contact = await prisma.maintenance_contacts.create({
    data: {
      id: Math.random().toString(36).substring(2, 15),
      propertyId,
      name,
      phone,
      email,
      category,
      notes,
      isPreferred: isPreferred || false,
    },
  });
  res.status(201).json(contact);
});

// PUT /api/maintenance/:id
router.put('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const existing = await prisma.maintenance_contacts.findUnique({ where: { id }, include: { property: true } });
  if (!existing) return res.status(404).json({ error: 'Non trovato' });

  const property = await prisma.properties.findFirst({ where: { id: existing.propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  const { name, phone, email, category, notes, isPreferred } = req.body;
  const updated = await prisma.maintenance_contacts.update({
    where: { id },
    data: { name, phone, email, category, notes, isPreferred },
  });
  res.json(updated);
});

// DELETE /api/maintenance/:id
router.delete('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const existing = await prisma.maintenance_contacts.findUnique({ where: { id }, include: { property: true } });
  if (!existing) return res.status(404).json({ error: 'Non trovato' });

  const property = await prisma.properties.findFirst({ where: { id: existing.propertyId, accountId } });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  await prisma.maintenance_contacts.delete({ where: { id } });
  res.status(204).send();
});

export { router as maintenanceRouter };