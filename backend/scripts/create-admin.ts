import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in your private local .env file.');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error('This email already exists. No account or password was changed.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const role = await prisma.role.upsert({
    where: { name: 'Super Admin' },
    update: {},
    create: { name: 'Super Admin', description: 'Full HRMS administration access' },
  });

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      status: 'ACTIVE',
      userRoles: { create: { role: { connect: { id: role.id } } } },
    },
    select: { id: true, email: true, status: true },
  });

  process.stdout.write(`Created initial Super Admin: ${user.email}\n`);
}

main()
  .catch((error) => {
    process.stderr.write(`${error.message ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
