import { z } from 'zod';
import { ACTIVITY_EVENT_TYPES } from '../config/constants.js';
import { objectIdSchema } from './common.validator.js';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PUBLIC_COMPANY_KEY_REGEX = /^[a-z0-9-]{3,64}$/;
const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{8,100}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_SITE_PAGES = Object.freeze([
  '/',
  '/home',
  '/product',
  '/pricing',
  '/about',
  '/contact',
  '/brochure',
]);

export const demoSessionBodySchema = z
  .object({
    rotateVisitor: z.boolean().optional().default(false),
  })
  .strict();

export const linkVisitorBodySchema = z
  .object({
    visitorId: z
      .string({ error: 'visitorId is required.' })
      .trim()
      .regex(UUID_V4_REGEX, 'visitorId must be a valid UUID v4.'),
    visitorToken: z
      .string({ error: 'visitorToken is required.' })
      .trim()
      .min(16, 'visitorToken is invalid.')
      .max(512, 'visitorToken is invalid.'),
    publicCompanyKey: z
      .string({ error: 'publicCompanyKey is required.' })
      .trim()
      .toLowerCase()
      .regex(PUBLIC_COMPANY_KEY_REGEX, 'publicCompanyKey must match ^[a-z0-9-]{3,64}$.'),
  })
  .strict();

const activityMetadataInputSchema = z
  .object({
    enquiryName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).optional(),
    enquiryEmail: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .regex(EMAIL_REGEX, 'Please provide a valid email address.')
      .optional(),
    enquiryPhone: z
      .string()
      .trim()
      .min(5, 'Phone must be at least 5 characters.')
      .max(20, 'Phone must not exceed 20 characters.')
      .optional(),
    enquiryMessage: z
      .string()
      .trim()
      .min(10, 'Message must be at least 10 characters.')
      .max(1000, 'Message must not exceed 1000 characters.')
      .optional(),
    brochureName: z.string().trim().min(3).max(120).optional(),
    referrer: z.string().trim().max(200).optional(),
  })
  .strict();

export const createActivityBodySchema = z
  .object({
    eventId: z
      .string({ error: 'eventId is required.' })
      .trim()
      .regex(UUID_V4_REGEX, 'eventId must be a valid UUID v4.'),
    visitorId: z
      .string({ error: 'visitorId is required.' })
      .trim()
      .regex(UUID_V4_REGEX, 'visitorId must be a valid UUID v4.'),
    visitorToken: z
      .string({ error: 'visitorToken is required.' })
      .trim()
      .min(16, 'visitorToken is invalid.')
      .max(512, 'visitorToken is invalid.'),
    sessionId: z
      .string({ error: 'sessionId is required.' })
      .trim()
      .regex(SESSION_ID_REGEX, 'sessionId must be 8-100 alphanumeric/dash/underscore characters.'),
    eventType: z.enum(ACTIVITY_EVENT_TYPES, {
      error: 'eventType must be one of the 6 official activity event types.',
    }),
    visitedPage: z
      .string({ error: 'visitedPage is required.' })
      .trim()
      .min(1)
      .max(200),
    publicCompanyKey: z
      .string()
      .trim()
      .toLowerCase()
      .regex(PUBLIC_COMPANY_KEY_REGEX, 'publicCompanyKey must match ^[a-z0-9-]{3,64}$.')
      .optional(),
    campaignId: objectIdSchema.nullable().optional(),
    metadata: activityMetadataInputSchema.optional().default({}),
  })
  .strict()
  .superRefine((data, ctx) => {
    const page = data.visitedPage.split('?')[0];

    if (data.eventType === 'Homepage Visit' && page !== '/' && page !== '/home') {
      ctx.addIssue({
        code: 'custom',
        path: ['visitedPage'],
        message: 'Homepage Visit must record visitedPage "/" or "/home".',
      });
    } else if (data.eventType === 'Product Page Visit' && !page.startsWith('/product')) {
      ctx.addIssue({
        code: 'custom',
        path: ['visitedPage'],
        message: 'Product Page Visit must record visitedPage starting with "/product".',
      });
    } else if (data.eventType === 'Pricing Page Visit' && !page.startsWith('/pricing')) {
      ctx.addIssue({
        code: 'custom',
        path: ['visitedPage'],
        message: 'Pricing Page Visit must record visitedPage starting with "/pricing".',
      });
    } else if (data.eventType === 'Contact Form Submission') {
      if (!page.startsWith('/contact')) {
        ctx.addIssue({
          code: 'custom',
          path: ['visitedPage'],
          message: 'Contact Form Submission must record visitedPage starting with "/contact".',
        });
      }
      if (!data.metadata?.enquiryName) {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', 'enquiryName'],
          message: 'enquiryName is required for Contact Form Submission.',
        });
      }
      if (!data.metadata?.enquiryEmail) {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', 'enquiryEmail'],
          message: 'enquiryEmail is required for Contact Form Submission.',
        });
      }
      if (!data.metadata?.enquiryMessage) {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', 'enquiryMessage'],
          message: 'enquiryMessage is required for Contact Form Submission.',
        });
      }
    } else if (!ALLOWED_SITE_PAGES.includes(page)) {
      ctx.addIssue({
        code: 'custom',
        path: ['visitedPage'],
        message: `visitedPage "${page}" is not an approved JewelERP demonstration route.`,
      });
    }
  });

export const listActivitiesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    companyId: objectIdSchema.optional(),
    eventType: z.enum(ACTIVITY_EVENT_TYPES).optional(),
    sessionId: z.string().trim().min(8).max(100).optional(),
  })
  .strict();
