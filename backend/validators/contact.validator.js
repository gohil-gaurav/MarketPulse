import { z } from 'zod';
import { buildBooleanQuerySchema, objectIdSchema } from './common.validator.js';

export const CONTACT_SORT_FIELDS = Object.freeze(['createdAt', 'firstName', 'lastName', 'email']);
export const CONTACT_SORT_ORDERS = Object.freeze(['asc', 'desc']);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const listContactsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    companyId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(CONTACT_SORT_FIELDS).default('createdAt'),
    sortOrder: z.enum(CONTACT_SORT_ORDERS).default('desc'),
    includeArchived: buildBooleanQuerySchema(),
  })
  .strict();

export const createContactBodySchema = z
  .object({
    firstName: z
      .string({ error: 'First name is required.' })
      .trim()
      .min(1, 'First name is required.')
      .max(60, 'First name must not exceed 60 characters.'),
    lastName: z
      .string({ error: 'Last name is required.' })
      .trim()
      .min(1, 'Last name is required.')
      .max(60, 'Last name must not exceed 60 characters.'),
    email: z
      .string({ error: 'Contact email is required.' })
      .trim()
      .toLowerCase()
      .max(254, 'Email must not exceed 254 characters.')
      .regex(EMAIL_REGEX, 'Please provide a valid contact email address.'),
    phone: z
      .string({ error: 'Phone number is required.' })
      .trim()
      .min(5, 'Phone number must be at least 5 characters.')
      .max(20, 'Phone number must not exceed 20 characters.'),
    designation: z
      .string({ error: 'Designation is required.' })
      .trim()
      .min(2, 'Designation must be at least 2 characters.')
      .max(100, 'Designation must not exceed 100 characters.'),
    companyId: objectIdSchema,
  })
  .strict();

export const updateContactBodySchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, 'First name cannot be empty.')
      .max(60, 'First name must not exceed 60 characters.')
      .optional(),
    lastName: z
      .string()
      .trim()
      .min(1, 'Last name cannot be empty.')
      .max(60, 'Last name must not exceed 60 characters.')
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'Email must not exceed 254 characters.')
      .regex(EMAIL_REGEX, 'Please provide a valid contact email address.')
      .optional(),
    phone: z
      .string()
      .trim()
      .min(5, 'Phone number must be at least 5 characters.')
      .max(20, 'Phone number must not exceed 20 characters.')
      .optional(),
    designation: z
      .string()
      .trim()
      .min(2, 'Designation must be at least 2 characters.')
      .max(100, 'Designation must not exceed 100 characters.')
      .optional(),
    companyId: objectIdSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.firstName !== undefined ||
      data.lastName !== undefined ||
      data.email !== undefined ||
      data.phone !== undefined ||
      data.designation !== undefined ||
      data.companyId !== undefined,
    {
      message: 'At least one updatable field must be provided.',
    },
  );
