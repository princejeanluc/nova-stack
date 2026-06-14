import { PrismaClient, UserRole, AccountType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@example.com';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash('Admin1234!', 12),
        name: 'Admin',
        role: UserRole.SUPER_ADMIN,
        accountType: AccountType.ENTERPRISE,
        emailVerified: true,
      },
    });
    console.log('Seed: admin user created');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
