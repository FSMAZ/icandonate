/**
 * Promote a user to admin (and optionally set password).
 *
 * Usage:
 *   npx tsx scripts/make-admin.ts you@email.com
 *   npx tsx scripts/make-admin.ts you@email.com YourTempPass123
 */
import path from "path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { config as loadEnv } from "dotenv";

loadEnv({ path: path.join(process.cwd(), ".env") });

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Usage: npx tsx scripts/make-admin.ts you@email.com [optionalPassword]",
    );
  }
  const password = process.argv[3]?.trim();

  const data: {
    isAdmin: boolean;
    passwordHash?: string;
    emailVerifiedAt?: Date;
  } = { isAdmin: true };
  if (password) {
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters");
    }
    data.passwordHash = await bcrypt.hash(password, 12);
    data.emailVerifiedAt = new Date();
  }

  const user = await prisma.user.update({
    where: { email },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      isAdmin: true,
      emailVerifiedAt: true,
    },
  });

  console.log(JSON.stringify({ ...user, passwordSet: Boolean(password) }, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
