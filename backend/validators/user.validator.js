import { z } from 'zod';
import {
  REMINDER_WINDOW_MAX_HOURS,
  REMINDER_WINDOW_MIN_HOURS,
  USER_ROLES,
} from '../config/constants.js';
import { validatePasswordInput } from '../utils/password.js';
import { buildBooleanQuerySchema, objectIdSchema } from './common.validator.js';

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

export const listUsersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    role: z.enum(USER_ROLES).optional(),
    isActive: buildBooleanQuerySchema(),
    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const teamRepsQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const createUserBodySchema = z
  .object({
    name: z
      .string({ error: 'Name is required.' })
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must not exceed 100 characters.'),
    email: normalizedEmailSchema,
    password: passwordPolicySchema,
    role: z.enum(USER_ROLES),
    phone: z.string().trim().max(20, 'Phone must not exceed 20 characters.').optional().default(''),
    managerId: objectIdSchema.nullable().optional().default(null),
    isActive: z.boolean().optional().default(true),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.role !== 'Sales Representative' && data.managerId !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['managerId'],
        message: 'managerId is valid only for Sales Representative accounts.',
      });
    }
  });

export const updateUserBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must not exceed 100 characters.')
      .optional(),
    email: normalizedEmailSchema.optional(),
    phone: z.string().trim().max(20, 'Phone must not exceed 20 characters.').optional(),
    role: z.enum(USER_ROLES).optional(),
    managerId: objectIdSchema.nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.phone !== undefined ||
      data.role !== undefined ||
      data.managerId !== undefined ||
      data.isActive !== undefined,
    {
      message: 'At least one updatable field must be provided.',
    },
  );

export const updateSystemSettingsBodySchema = z
  .object({
    organizationName: z
      .string()
      .trim()
      .min(2, 'Organization name must be at least 2 characters.')
      .max(100, 'Organization name must not exceed 100 characters.')
      .optional(),
    reminderWindowHours: z
      .number({ error: 'reminderWindowHours must be an integer.' })
      .int('reminderWindowHours must be an integer.')
      .min(
        REMINDER_WINDOW_MIN_HOURS,
        `reminderWindowHours must be between ${REMINDER_WINDOW_MIN_HOURS} and ${REMINDER_WINDOW_MAX_HOURS}.`,
      )
      .max(
        REMINDER_WINDOW_MAX_HOURS,
        `reminderWindowHours must be between ${REMINDER_WINDOW_MIN_HOURS} and ${REMINDER_WINDOW_MAX_HOURS}.`,
      )
      .optional(),
  })
  .strict()
  .refine(
    (data) => data.organizationName !== undefined || data.reminderWindowHours !== undefined,
    {
      message: 'At least one settings field (organizationName or reminderWindowHours) must be provided.',
    },
  );
