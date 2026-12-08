import { describe, expect, it } from 'vitest';
import {
  addCampaignAccountsBodySchema,
  createCampaignBodySchema,
  targetCompaniesQuerySchema,
  updateCampaignBodySchema,
} from '../../validators/campaign.validator.js';

describe('MP-043 Campaign Validator Unit Tests', () => {
  it('validates valid campaign creation payload and rejects endDate < startDate', () => {
    const valid = createCampaignBodySchema.safeParse({
      name: 'Jewellery ERP Q4',
      description: 'Targeting high-intent jewellery retailers across India.',
      targetIndustry: 'Jewellery Retail',
      targetLocation: 'Mumbai',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 60,
      startDate: '2026-12-01T00:00:00.000Z',
      endDate: '2026-12-31T23:59:59.000Z',
      status: 'Draft',
      targetMetric: 'converted_leads',
      targetGoal: 3,
    });
    expect(valid.success).toBe(true);

    const invalidDate = createCampaignBodySchema.safeParse({
      name: 'Invalid Date Campaign',
      description: 'End date is before start date.',
      targetIndustry: 'All',
      targetLocation: 'All',
      minIntentScore: 40,
      startDate: '2026-12-31T00:00:00.000Z',
      endDate: '2026-12-01T00:00:00.000Z',
    });
    expect(invalidDate.success).toBe(false);
  });

  it('parses comma-separated sizes and enforces bounds on targetCompaniesQuerySchema', () => {
    const parsed = targetCompaniesQuerySchema.safeParse({
      industry: 'Jewellery Retail',
      minIntentScore: '60',
      sizes: 'Medium,Large',
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data.sizes).toEqual(['Medium', 'Large']);
    expect(parsed.data.minIntentScore).toBe(60);

    const badScore = targetCompaniesQuerySchema.safeParse({ minIntentScore: 150 });
    expect(badScore.success).toBe(false);
  });

  it('rejects empty update payloads and validates addCampaignAccountsBodySchema', () => {
    expect(updateCampaignBodySchema.safeParse({}).success).toBe(false);
    expect(
      addCampaignAccountsBodySchema.safeParse({
        companyIds: ['675500000000000000000101'],
      }).success,
    ).toBe(true);
    expect(addCampaignAccountsBodySchema.safeParse({ companyIds: ['bad-id'] }).success).toBe(false);
  });
});
