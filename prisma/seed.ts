import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(process.env['DATABASE_URL'] as string),
});

async function main() {
  await prisma.user.deleteMany();
  await Promise.all(
    Array.from({ length: 15 }).map((_, i) => {
      return prisma.user.upsert({
        where: { id: i + 1 },
        update: {},
        create: {
          email: faker.internet.email(),
          banned: faker.datatype.boolean(),
        },
      });
    }),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
