import { z } from 'zod';
import { LEAD_STAGES } from '../config/constants.js';
import { isValidNonNegativeDecimal128 } from '../utils/decimal.js';
import { objectIdSchema } from './common.validator.js';

export const LEAD_SORT_FIELDS = Object.freeze([
  'createdAt',
  'updatedAt',
  'estimatedValue',
  'nextFollowUpAt',
  'title',
]);
export const LEAD_SORT_ORDERS = Object.freeze(['asc', 'desc']);

const estimatedValueSchema = z
  .union([z.number(), z.string()], { error: 'Estimated value is required.' })
  .refine(
    (value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        return false;
      }
      return isValidNonNegativeDecimal128(value);
    },
    'estimatedValue must be a finite non-negative INR decimal with at most 2 decimal places.',
  );

const optionalFollowUpSchema = z
  .union([
    z.string().datetime({ offset: true, message: 'nextFollowUpAt must be a valid ISO datetime.' }),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'nextFollowUpAt must be a valid ISO date or datetime.'),
    z.null(),
  ])
  .optional();

export const listLeadsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum(LEAD_STAGES).optional(),
    companyId: objectIdSchema.optional(),
    assignedTo: objectIdSchema.optional(),
    campaignId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(LEAD_SORT_FIELDS).default('createdAt'),
    sortOrder: z.enum(LEAD_SORT_ORDERS).default('desc'),
  })
  .strict();

export const listLeadsKanbanQuerySchema = z
  .object({
    perStageLimit: z.coerce.number().int().min(1).max(20).default(5),
    status: z.enum(LEAD_STAGES).optional(),
    companyId: objectIdSchema.optional(),
    assignedTo: objectIdSchema.optional(),
    campaignId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(LEAD_SORT_FIELDS).default('createdAt'),
    sortOrder: z.enum(LEAD_SORT_ORDERS).default('desc'),
  })
  .strict();

export const createLeadBodySchema = z
  .object({
    title: z
      .string({ error: 'Lead title is required.' })
      .trim()
      .min(3, 'Lead title must be at least 3 characters.')
      .max(150, 'Lead title must not exceed 150 characters.'),
    companyId: objectIdSchema,
    contactId: objectIdSchema,
    assignedTo: objectIdSchema.optional(),
    status: z.enum(LEAD_STAGES).optional().default('New'),
    estimatedValue: estimatedValueSchema,
    campaignId: objectIdSchema.nullable().optional().default(null),
    nextFollowUpAt: optionalFollowUpSchema.default(null),
    note: z
      .string()
      .trim()
      .min(1, 'Initial note cannot be empty.')
      .max(2000, 'Note must not exceed 2000 characters.')
      .optional(),
  })
  .strict();

export const updateLeadBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Lead title must be at least 3 characters.')
      .max(150, 'Lead title must not exceed 150 characters.')
      .optional(),
    contactId: objectIdSchema.optional(),
    status: z.enum(LEAD_STAGES).optional(),
    estimatedValue: estimatedValueSchema.optional(),
    campaignId: objectIdSchema.nullable().optional(),
    nextFollowUpAt: optionalFollowUpSchema,
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.contactId !== undefined ||
      data.status !== undefined ||
      data.estimatedValue !== undefined ||
      data.campaignId !== undefined ||
      data.nextFollowUpAt !== undefined,
    {
      message: 'At least one updatable field must be provided.',
    },
  );

export const assignLeadBodySchema = z
  .object({
    assignedTo: objectIdSchema,
  })
  .strict();

export const addLeadNoteBodySchema = z
  .object({
    text: z
      .string({ error: 'Note text is required.' })
      .trim()
      .min(1, 'Note text is required.')
      .max(2000, 'Note text must not exceed 2000 characters.'),
  })
  .strict();

export const convertEnquiryToLeadBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Lead title must be at least 3 characters.')
      .max(150, 'Lead title must not exceed 150 characters.')
      .optional(),
    contactId: objectIdSchema,
    assignedTo: objectIdSchema.optional(),
    estimatedValue: estimatedValueSchema.optional().default('0.00'),
    note: z
      .string()
      .trim()
      .min(1, 'Note cannot be empty.')
      .max(2000, 'Note must not exceed 2000 characters.')
      .optional(),
  })
  .strict();
