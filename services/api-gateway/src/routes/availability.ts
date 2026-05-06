import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const router = Router();
const prisma = new PrismaClient();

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

router.get('/:propertyId', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId } = req.params;
  const { start, end } = req.query;

  const property = await prisma.properties.findFirst({
    where: { id: propertyId, accountId },
  });
  if (!property) return res.status(404).json({ error: 'Proprietà non trovata' });

  const whereClause: any = { propertyId };
  if (start && end) {
    whereClause.startDate = { gte: new Date(start as string) };
    whereClause.endDate = { lte: new Date(end as string) };
  }

  const blocks = await prisma.availability_blocks.findMany({
    where: whereClause,
    select: {
      id: true,
      startDate: true,
      endDate: true,
      status: true,
      notes: true,
    },
  });

  res.json(blocks);
});

router.post('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId, startDate, endDate, status, notes } = req.body;

  const property = await prisma.properties.findFirst({
    where: { id: propertyId, accountId },
  });
  if (!property) return res.status(404).json({ error: 'Proprietà non trovata' });

  const newBlock = await prisma.availability_blocks.create({
    data: {
      propertyId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: status || 'BLOCKED',
      source: 'MANUAL',
      notes: notes || '',
    },
  });
  res.status(201).json(newBlock);
});

router.delete('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;

  const block = await prisma.availability_blocks.findUnique({
    where: { id },
  });
  if (!block) return res.status(404).json({ error: 'Blocco non trovato' });

  const property = await prisma.properties.findFirst({
    where: { id: block.propertyId, accountId },
  });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  await prisma.availability_blocks.delete({ where: { id } });
  res.status(204).send();
});

export { router as availabilityRouter };