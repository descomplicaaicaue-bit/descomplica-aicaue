import { randomBytes, scryptSync } from 'node:crypto';
import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString('base64url');
  const hash = scryptSync(password, salt, 64).toString('base64url');

  return `scrypt$${salt}$${hash}`;
}

async function main() {
  const name = process.env.SEED_ADMIN_NAME ?? 'Admin Descomplica';
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@descomplica.local';
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password || password === 'troque-esta-senha') {
    throw new Error('Defina SEED_ADMIN_PASSWORD com uma senha segura antes de rodar o seed.');
  }

  await prisma.user.upsert({
    where: { email },
    update: {
      name,
      role: UserRole.ADMIN,
      passwordHash: hashPassword(password),
    },
    create: {
      name,
      email,
      role: UserRole.ADMIN,
      passwordHash: hashPassword(password),
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
