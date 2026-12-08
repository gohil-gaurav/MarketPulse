import { z } from 'zod';
import { validatePasswordInput } from '../utils/password.js';

const normalizedEmailSchema = z
  .string({ error: 'Email must be a string.' })
  .trim()
  .toLowerCase()
  .max(254, 'Email must not exceed 254 characters.')
  .email('Please provide a valid email address.');

const passwordPolicySchema = z
  .string({ error: 'Password must be a string.' })
  .superRefine((val, ctx) => {
    const result = validatePasswordInput(val);
    if (!result.valid) {
      ctx.addIssue({
        code: 'custom',
        message: result.message,
      });
    }
  });

const phoneSchema = z
  .string({ error: 'Phone must be a string.' })
  .trim()
  .max(20, 'Phone must not exceed 20 characters.');

export const registerBodySchema = z
  .object({
    name: z
      .string({ error: 'Name is required.' })
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must not exceed 100 characters.'),
    email: normalizedEmailSchema,
    password: passwordPolicySchema,
    phone: phoneSchema.optional().default(''),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: normalizedEmailSchema,
    password: z
      .string({ error: 'Password is required.' })
      .min(1, 'Password is required.'),
  })
  .strict();

export const updateProfileBodySchema = z
  .object({
    name: z
      .string({ error: 'Name must be a string.' })
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must not exceed 100 characters.')
      .optional(),
    phone: phoneSchema.optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: 'At least one profile field (name or phone) must be provided.',
  });

export const changePasswordBodySchema = z
  .object({
    currentPassword: z
      .string({ error: 'Current password is required.' })
      .min(1, 'Current password is required.'),
    newPassword: passwordPolicySchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'New password must differ from your current password.',
  });
