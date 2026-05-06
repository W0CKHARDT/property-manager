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

// GET /api/bookings
router.get('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { propertyId } = req.query;
  let where: any = {};

  if (propertyId) {
    const property = await prisma.properties.findFirst({
      where: { id: propertyId as string, accountId },
    });
    if (!property) return res.status(403).json({ error: 'Proprietà non accessibile' });
    where.propertyId = propertyId;
  } else {
    const userProperties = await prisma.properties.findMany({
      where: { accountId },
      select: { id: true },
    });
    where.propertyId = { in: userProperties.map(p => p.id) };
  }

  const bookings = await prisma.bookings.findMany({
    where,
    include: { property: true },
    orderBy: { checkInDate: 'desc' },
  });
  res.json(bookings);
});

// GET /api/bookings/:id
router.get('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const booking = await prisma.bookings.findUnique({
    where: { id: req.params.id },
    include: { property: true },
  });
  if (!booking) return res.status(404).json({ error: 'Non trovata' });

  const property = await prisma.properties.findFirst({
    where: { id: booking.propertyId, accountId },
  });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  res.json(booking);
});

// POST /api/bookings (crea prenotazione + blocco disponibilità)
router.post('/', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const {
    propertyId,
    guestName,
    guestEmail,
    guestPhone,
    adults,
    children,
    infants,
    checkInDate,
    checkOutDate,
    totalAmount,
    currency,
    specialRequests,
  } = req.body;

  const property = await prisma.properties.findFirst({
    where: { id: propertyId, accountId },
  });
  if (!property) return res.status(404).json({ error: 'Proprietà non trovata' });

  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
  const totalNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Controlla conflitti con availability_blocks
  const overlapping = await prisma.availability_blocks.findFirst({
    where: {
      propertyId,
      OR: [
        { startDate: { lt: checkOut, gte: checkIn } },
        { endDate: { gt: checkIn, lte: checkOut } },
      ],
    },
  });
  if (overlapping) {
    return res.status(409).json({ error: 'Date non disponibili' });
  }

  const newBooking = await prisma.bookings.create({
    data: {
      propertyId,
      guestName,
      guestEmail,
      guestPhone,
      adults: adults || 1,
      children: children || 0,
      infants: infants || 0,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      totalNights,
      totalAmount,
      currency: currency || 'EUR',
      platform: 'DIRECT',
      status: 'CONFIRMED',
      paymentStatus: 'PENDING',
      specialRequests,
    },
  });

  await prisma.availability_blocks.create({
    data: {
      propertyId,
      startDate: checkIn,
      endDate: checkOut,
      status: 'BOOKED',
      source: 'MANUAL',
      notes: `Prenotazione ${newBooking.id}`,
    },
  });

  res.status(201).json(newBooking);
});

// PUT /api/bookings/:id
router.put('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const existing = await prisma.bookings.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Non trovata' });

  const property = await prisma.properties.findFirst({
    where: { id: existing.propertyId, accountId },
  });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  const {
    guestName,
    guestEmail,
    guestPhone,
    adults,
    children,
    infants,
    checkInDate,
    checkOutDate,
    totalAmount,
    status,
    paymentStatus,
  } = req.body;

  const updateData: any = {};
  if (guestName !== undefined) updateData.guestName = guestName;
  if (guestEmail !== undefined) updateData.guestEmail = guestEmail;
  if (guestPhone !== undefined) updateData.guestPhone = guestPhone;
  if (adults !== undefined) updateData.adults = adults;
  if (children !== undefined) updateData.children = children;
  if (infants !== undefined) updateData.infants = infants;
  if (totalAmount !== undefined) updateData.totalAmount = totalAmount;
  if (status !== undefined) updateData.status = status;
  if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;

  if (checkInDate && checkOutDate) {
    const newCheckIn = new Date(checkInDate);
    const newCheckOut = new Date(checkOutDate);
    updateData.checkInDate = newCheckIn;
    updateData.checkOutDate = newCheckOut;
    const diffTime = Math.abs(newCheckOut.getTime() - newCheckIn.getTime());
    updateData.totalNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    await prisma.availability_blocks.deleteMany({
      where: { propertyId: existing.propertyId, notes: `Prenotazione ${existing.id}` },
    });
    await prisma.availability_blocks.create({
      data: {
        propertyId: existing.propertyId,
        startDate: newCheckIn,
        endDate: newCheckOut,
        status: 'BOOKED',
        source: 'MANUAL',
        notes: `Prenotazione ${existing.id}`,
      },
    });
  }

  const updated = await prisma.bookings.update({
    where: { id },
    data: updateData,
  });
  res.json(updated);
});

// DELETE /api/bookings/:id
router.delete('/:id', async (req, res) => {
  const accountId = getAccountIdFromToken(req);
  if (!accountId) return res.status(401).json({ error: 'Non autorizzato' });

  const { id } = req.params;
  const booking = await prisma.bookings.findUnique({ where: { id } });
  if (!booking) return res.status(404).json({ error: 'Non trovata' });

  const property = await prisma.properties.findFirst({
    where: { id: booking.propertyId, accountId },
  });
  if (!property) return res.status(403).json({ error: 'Non autorizzato' });

  await prisma.availability_blocks.deleteMany({
    where: { propertyId: booking.propertyId, notes: `Prenotazione ${booking.id}` },
  });

  await prisma.bookings.delete({ where: { id } });
  res.status(204).send();
});

export { router as bookingsRouter };