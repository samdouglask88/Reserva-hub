import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { z } from 'zod';
import { Database } from '../database/database.module.js';
import { Role } from '../generated/prisma/client.js';
import { emailSchema, passwordSchema } from './credentials.js';

const input = z.object({
  RESERVA_USER_EMAIL: emailSchema,
  RESERVA_USER_PASSWORD: passwordSchema.pipe(z.string().min(12)),
  RESERVA_USER_ROLE: z.enum(Role).default(Role.EMPLOYEE),
});

async function createUser() {
  const credentials = input.safeParse(process.env);
  if (!credentials.success) {
    throw new Error(
      'Provide a valid email, a password of 12–256 characters, and EMPLOYEE or ADMIN',
    );
  }
  const db = new Database();
  try {
    const {
      RESERVA_USER_EMAIL: email,
      RESERVA_USER_PASSWORD: password,
      RESERVA_USER_ROLE: role,
    } = credentials.data;
    const passwordHash = await new PasswordHasher().hash(password);
    await db.user.create({ data: { email, passwordHash, role } });
  } finally {
    await db.$disconnect();
  }
}

try {
  await createUser();
  console.log('User created');
} catch (error) {
  if (error instanceof Error && 'code' in error && error.code === 'P2002') {
    console.error('A user with this email already exists');
  } else {
    console.error(
      'Unable to create user. Check the provisioning variables and database setup.',
    );
  }
  process.exitCode = 1;
}
