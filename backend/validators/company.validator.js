import { z } from 'zod';
import { COMPANY_SIZES, COMPANY_STATUSES } from '../config/constants.js';
import { isValidNonNegativeDecimal128 } from '../utils/decimal.js';
import { buildBooleanQuerySchema, objectIdSchema } from './common.validator.js';

export const COMPANY_SORT_FIELDS = Object.freeze(['intentScore', 'annualRevenue', 'createdAt']);
export const SORT_ORDERS = Object.freeze(['asc', 'desc']);

const WEBSITE_URL_REGEX = /^https?:\/\/.+/i;

const websiteSchema = z
  .string({ error: 'Website must be a string.' })
  .trim()
  .max(255, 'Website must not exceed 255 characters.')
  .refine(
    (value) => value === '' || WEBSITE_URL_REGEX.test(value),
    'Website must start with http:// or https:// when provided.',
  );

const annualRevenueSchema = z
  .union([z.number(), z.string()], { error: 'Annual revenue is required.' })
  .refine(
    (value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        return false;
      }
      return isValidNonNegativeDecimal128(value);
    },
    'annualRevenue must be a finite non-negative INR decimal with at most 2 decimal places.',
  );

export const listCompaniesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    search: z.string().trim().max(100).optional(),
    industry: z.string().trim().max(80).optional(),
    location: z.string().trim().max(120).optional(),
    size: z.enum(COMPANY_SIZES).optional(),
    status: z.enum(COMPANY_STATUSES).optional(),
    sortBy: z.enum(COMPANY_SORT_FIELDS).default('createdAt'),
    sortOrder: z.enum(SORT_ORDERS).default('desc'),
    includeArchived: buildBooleanQuerySchema(),
  })
  .strict();

export const createCompanyBodySchema = z
  .object({
    name: z
      .string({ error: 'Company name is required.' })
      .trim()
      .min(2, 'Company name must be at least 2 characters.')
      .max(150, 'Company name must not exceed 150 characters.'),
    website: websiteSchema.optional().default(''),
    industry: z
      .string({ error: 'Industry is required.' })
      .trim()
      .min(2, 'Industry must be at least 2 characters.')
      .max(80, 'Industry must not exceed 80 characters.'),
    location: z
      .string({ error: 'Location is required.' })
      .trim()
      .min(2, 'Location must be at least 2 characters.')
      .max(120, 'Location must not exceed 120 characters.'),
    employeeCount: z
      .coerce.number({ error: 'Employee count is required.' })
      .int('Employee count must be an integer.')
      .min(1, 'Employee count must be at least 1.'),
    annualRevenue: annualRevenueSchema,
    size: z.enum(COMPANY_SIZES, { error: 'Company size must be Small, Medium, or Large.' }),
    status: z.enum(COMPANY_STATUSES).optional().default('Prospect'),
    assignedTo: objectIdSchema.nullable().optional().default(null),
  })
  .strict();

export const updateCompanyBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Company name must be at least 2 characters.')
      .max(150, 'Company name must not exceed 150 characters.')
      .optional(),
    website: websiteSchema.optional(),
    industry: z
      .string()
      .trim()
      .min(2, 'Industry must be at least 2 characters.')
      .max(80, 'Industry must not exceed 80 characters.')
      .optional(),
    location: z
      .string()
      .trim()
      .min(2, 'Location must be at least 2 characters.')
      .max(120, 'Location must not exceed 120 characters.')
      .optional(),
    employeeCount: z
      .coerce.number({ error: 'Employee count must be an integer.' })
      .int('Employee count must be an integer.')
      .min(1, 'Employee count must be at least 1.')
      .optional(),
    annualRevenue: annualRevenueSchema.optional(),
    size: z.enum(COMPANY_SIZES).optional(),
    status: z.enum(COMPANY_STATUSES).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.website !== undefined ||
      data.industry !== undefined ||
      data.location !== undefined ||
      data.employeeCount !== undefined ||
      data.annualRevenue !== undefined ||
      data.size !== undefined ||
      data.status !== undefined,
    {
      message: 'At least one updatable field must be provided.',
    },
  );

export const assignCompanyBodySchema = z
  .object({
    assignedTo: objectIdSchema.nullable(),
  })
  .strict();
