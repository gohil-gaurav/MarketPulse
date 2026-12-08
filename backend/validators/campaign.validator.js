import { z } from 'zod';
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TARGET_METRICS,
  COMPANY_SIZES,
} from '../config/constants.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Must be a valid 24-character MongoDB ObjectId.');

function parseSizesInput(val) {
  if (val === undefined || val === null || val === '') return undefined;
  const raw = Array.isArray(val) ? val : String(val).split(',');
  return raw.map((item) => item.trim()).filter(Boolean);
}

export const listCampaignsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    status: z.enum(CAMPAIGN_STATUSES).optional(),
    includeArchived: z.enum(['true', 'false']).optional(),
    search: z.string().trim().max(120).optional(),
  })
  .strict();

export const targetCompaniesQuerySchema = z
  .object({
    industry: z.string().trim().max(80).optional(),
    location: z.string().trim().max(120).optional(),
    minIntentScore: z.coerce.number().int().min(0).max(100).optional(),
    sizes: z.preprocess(parseSizesInput, z.array(z.enum(COMPANY_SIZES)).optional()),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const createCampaignBodySchema = z
  .object({
    name: z.string().trim().min(3).max(150),
    description: z.string().trim().min(5).max(2000),
    targetIndustry: z.string().trim().min(2).max(80),
    targetLocation: z.string().trim().min(2).max(120),
    targetCompanySizes: z.array(z.enum(COMPANY_SIZES)).max(3).default([]),
    minIntentScore: z.coerce.number().int().min(0).max(100).default(0),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    status: z.enum(['Draft', 'Active']).default('Draft'),
    targetMetric: z.enum(CAMPAIGN_TARGET_METRICS).default('converted_leads'),
    targetGoal: z.coerce.number().int().min(1).max(100000).default(1),
    companyIds: z.array(objectIdSchema).max(500).optional(),
  })
  .strict()
  .refine((data) => data.endDate >= data.startDate, {
    message: 'endDate must be on or after startDate.',
    path: ['endDate'],
  });

export const updateCampaignBodySchema = z
  .object({
    name: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(5).max(2000).optional(),
    targetIndustry: z.string().trim().min(2).max(80).optional(),
    targetLocation: z.string().trim().min(2).max(120).optional(),
    targetCompanySizes: z.array(z.enum(COMPANY_SIZES)).max(3).optional(),
    minIntentScore: z.coerce.number().int().min(0).max(100).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    status: z.enum(CAMPAIGN_STATUSES).optional(),
    targetMetric: z.enum(CAMPAIGN_TARGET_METRICS).optional(),
    targetGoal: z.coerce.number().int().min(1).max(100000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const addCampaignAccountsBodySchema = z
  .object({
    companyIds: z.array(objectIdSchema).min(1).max(500),
  })
  .strict();
