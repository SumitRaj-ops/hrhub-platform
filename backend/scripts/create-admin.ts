import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const defaultRoles = [
  ['Super Admin', 'Full HRMS administration access'],
  ['HR Admin', 'Manage HR operations and employee records'],
  ['HR Executive', 'Handle day-to-day HR tasks'],
  ['Accounts', 'Manage payroll and approved financial workflows'],
  ['Department Manager', 'Manage department team and approvals'],
  ['Field Supervisor', 'Manage field staff attendance and reports'],
  ['Employee', 'Employee self-service access'],
] as const;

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
  const roles = new Map<string, string>();
  for (const [name, description] of defaultRoles) {
    const role = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description },
    });
    roles.set(name, role.id);
  }

  const superAdminRoleId = roles.get('Super Admin');
  if (!superAdminRoleId) throw new Error('Super Admin role could not be initialized.');

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      status: 'ACTIVE',
      userRoles: { create: { role: { connect: { id: superAdminRoleId } } } },
    },
    select: { id: true, email: true, status: true },
  });

  process.stdout.write(`Created initial Super Admin: ${user.email}\n`);
  process.stdout.write(`Initialized ${roles.size} standard HRMS roles.\n`);
}

main()
  .catch((error) => {
    process.stderr.write(`${error.message ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
