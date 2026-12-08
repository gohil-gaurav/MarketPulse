import { z } from 'zod';
import { TASK_STATUSES } from '../config/constants.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Must be a valid 24-character ObjectId.');

export const taskIdParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const listTasksQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    search: z.string().trim().max(100).optional(),
    status: z.enum([...TASK_STATUSES, 'Overdue']).optional(),
    assignedTo: objectIdSchema.optional(),
    companyId: objectIdSchema.optional(),
    leadId: objectIdSchema.optional(),
    dueFrom: z.coerce.date().optional(),
    dueTo: z.coerce.date().optional(),
    sort: z
      .enum([
        'dueDate',
        '-dueDate',
        'createdAt',
        '-createdAt',
        'title',
        '-title',
        'status',
        '-status',
      ])
      .default('dueDate'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.dueFrom && data.dueTo && data.dueTo < data.dueFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'dueTo must be on or after dueFrom.',
        path: ['dueTo'],
      });
    }
  });

export const createTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Task title must be at least 3 characters.')
      .max(150, 'Task title must not exceed 150 characters.'),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters.')
      .optional()
      .default(''),
    assignedTo: objectIdSchema.optional(),
    companyId: objectIdSchema.nullable().optional(),
    leadId: objectIdSchema.nullable().optional(),
    dueDate: z.coerce.date({
      error: 'A valid dueDate is required.',
    }),
    status: z.enum(TASK_STATUSES).optional().default('Pending'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.companyId && !data.leadId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Task must be associated with at least a companyId or leadId.',
        path: ['companyId'],
      });
    }
  });

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Task title must be at least 3 characters.')
      .max(150, 'Task title must not exceed 150 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters.')
      .optional(),
    assignedTo: objectIdSchema.optional(),
    companyId: objectIdSchema.nullable().optional(),
    leadId: objectIdSchema.nullable().optional(),
    dueDate: z.coerce.date({
      error: 'dueDate must be a valid date.',
    }).optional(),
    status: z.enum(TASK_STATUSES).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one updatable task field must be provided.',
        path: [],
      });
    }
  });
