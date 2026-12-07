import { z } from 'zod';
import type { Role } from './constants.js';

const email = z
  .string()
  .trim()
  .max(254, 'This email is too long')
  .pipe(z.email('Enter a valid email address'));

export const PASSWORD_MIN = 10;

export const registerSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name').max(50, 'Use 50 characters or fewer'),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
    .max(128, 'Use 128 characters or fewer'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

/** No length rule on sign-in, so old passwords keep working if the rule changes. */
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128, 'Use 128 characters or fewer'),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** What the API tells a signed-in user about themselves. */
export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: Role;
  createdAt: string;
}
