import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());
export const passwordSchema = z.string().min(1).max(256);
export const loginSchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
});
