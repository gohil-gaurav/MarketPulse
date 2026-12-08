import { describe, expect, it } from 'vitest';
import { resolveIstDateRange } from '../../services/analytics.service.js';
import { dashboardQuerySchema } from '../../validators/analytics.validator.js';

describe('MP-048 Analytics Validator & IST Range Unit Tests', () => {
  it('validates supported query params and rejects unsupported filters or malformed date ranges', () => {
    expect(dashboardQuerySchema.safeParse({}).success).toBe(true);
    expect(dashboardQuerySchema.safeParse({ months: '6' }).success).toBe(true);
    expect(dashboardQuerySchema.safeParse({ months: '13' }).success).toBe(false);
    expect(dashboardQuerySchema.safeParse({ months: '0' }).success).toBe(false);

    // Unsupported filter rejected by .strict()
    expect(dashboardQuerySchema.safeParse({ companyId: '123' }).success).toBe(false);

    // Single date boundary rejected
    expect(
      dashboardQuerySchema.safeParse({ startDate: '2026-10-01T00:00:00.000Z' }).success,
    ).toBe(false);

    // Inverted range rejected
    expect(
      dashboardQuerySchema.safeParse({
        startDate: '2026-12-10T00:00:00.000Z',
        endDate: '2026-12-01T00:00:00.000Z',
      }).success,
    ).toBe(false);

    // Unbounded > 366-day range rejected
    expect(
      dashboardQuerySchema.safeParse({
        startDate: '2025-01-01T00:00:00.000Z',
        endDate: '2026-12-01T00:00:00.000Z',
      }).success,
    ).toBe(false);

    // Valid custom range accepted
    expect(
      dashboardQuerySchema.safeParse({
        startDate: '2026-10-01T00:00:00.000Z',
        endDate: '2026-12-08T23:59:59.999Z',
      }).success,
    ).toBe(true);
  });

  it('computes ordered IST calendar month keys across explicit UTC ranges', () => {
    // 2026-11-30T18:30:00Z == 2026-12-01T00:00:00+05:30 (IST)
    const range = resolveIstDateRange({
      startDate: new Date('2026-10-01T00:00:00.000Z'),
      endDate: new Date('2026-11-30T18:30:00.000Z'),
    });

    expect(range.monthKeys).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(range.months).toBe(3);

    const defaultRange = resolveIstDateRange({ months: 6 });
    expect(defaultRange.monthKeys).toHaveLength(6);
  });
});
