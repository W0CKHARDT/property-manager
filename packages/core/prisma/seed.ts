import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  await prisma.users.deleteMany();
  await prisma.accounts.deleteMany();
  await prisma.properties.deleteMany();

  const account = await prisma.accounts.create({
    data: {
      id: randomBytes(16).toString('hex'),
      email: 'admin@example.com',
      companyName: 'Property Manager Demo',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  const hashedPassword = await bcrypt.hash('Admin123!', 10);
  await prisma.users.create({
    data: {
      id: randomBytes(16).toString('hex'),
      email: 'admin@example.com',
      passwordHash: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      accountId: account.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await prisma.properties.create({
    data: {
      id: randomBytes(16).toString('hex'),
      internalName: 'Casa al mare',
      city: 'Rimini',
      basePrice: 150,
      accountId: account.id,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  console.log('✅ Seed completato!');
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());