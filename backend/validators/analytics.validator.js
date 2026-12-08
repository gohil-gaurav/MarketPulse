import { z } from 'zod';

const MAX_DATE_RANGE_DAYS = 366;

export const dashboardQuerySchema = z
  .object({
    months: z.coerce.number().int().min(1).max(12).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasStart = data.startDate !== undefined;
    const hasEnd = data.endDate !== undefined;

    if (hasStart !== hasEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Both startDate and endDate must be provided together.',
        path: [hasStart ? 'endDate' : 'startDate'],
      });
      return;
    }

    if (hasStart && hasEnd) {
      if (data.endDate < data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'endDate must be on or after startDate.',
          path: ['endDate'],
        });
        return;
      }

      const spanMs = data.endDate.getTime() - data.startDate.getTime();
      if (spanMs > MAX_DATE_RANGE_DAYS * 86_400_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Date range must not exceed ${MAX_DATE_RANGE_DAYS} days.`,
          path: ['endDate'],
        });
      }
    }
  });
