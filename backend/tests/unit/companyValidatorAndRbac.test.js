import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  assignCompanyBodySchema,
  createCompanyBodySchema,
  listCompaniesQuerySchema,
  updateCompanyBodySchema,
} from '../../validators/company.validator.js';
import { sanitizeCompany } from '../../services/company.service.js';

describe('Company Validators & Projection Unit Tests', () => {
  it('accepts valid company creation payload with INR Decimal128 string/number', () => {
    const parsed = createCompanyBodySchema.safeParse({
      name: 'Aurora Jewels Pvt Ltd',
      website: 'https://aurorajewels.example',
      industry: 'Jewellery',
      location: 'Mumbai',
      employeeCount: 240,
      annualRevenue: '4500000.75',
      size: 'Large',
      status: 'Customer',
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data.annualRevenue).toBe('4500000.75');
  });

  it('rejects negative, >2 decimal, or excessive annualRevenue', () => {
    expect(
      createCompanyBodySchema.safeParse({
        name: 'Bad Rev Co',
        industry: 'Jewellery',
        location: 'Surat',
        employeeCount: 10,
        annualRevenue: -100,
        size: 'Small',
      }).success,
    ).toBe(false);

    expect(
      createCompanyBodySchema.safeParse({
        name: 'Bad Dec Co',
        industry: 'Jewellery',
        location: 'Surat',
        employeeCount: 10,
        annualRevenue: '12500.123',
        size: 'Small',
      }).success,
    ).toBe(false);
  });

  it('rejects protected-field mass assignment on create and update', () => {
    const createAttempt = createCompanyBodySchema.safeParse({
      name: 'Mass Assign Co',
      industry: 'Jewellery',
      location: 'Jaipur',
      employeeCount: 50,
      annualRevenue: 1000000,
      size: 'Medium',
      intentScore: 95,
    });
    expect(createAttempt.success).toBe(false);

    const updateAttempt = updateCompanyBodySchema.safeParse({
      name: 'Updated Co',
      isArchived: true,
    });
    expect(updateAttempt.success).toBe(false);

    const assignViaUpdate = updateCompanyBodySchema.safeParse({
      assignedTo: new mongoose.Types.ObjectId().toString(),
    });
    expect(assignViaUpdate.success).toBe(false);
  });

  it('validates listCompaniesQuerySchema allowlist and max limit 50', () => {
    const valid = listCompaniesQuerySchema.safeParse({
      page: '2',
      limit: '50',
      sortBy: 'intentScore',
      sortOrder: 'desc',
      size: 'Large',
      status: 'Customer',
      includeArchived: 'true',
    });
    expect(valid.success).toBe(true);
    expect(valid.data.limit).toBe(50);
    expect(valid.data.includeArchived).toBe(true);

    expect(listCompaniesQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
    expect(listCompaniesQuerySchema.safeParse({ sortBy: 'passwordHash' }).success).toBe(false);
    expect(listCompaniesQuerySchema.safeParse({ unknownParam: '1' }).success).toBe(false);
  });

  it('validates assignCompanyBodySchema ObjectId or null', () => {
    expect(assignCompanyBodySchema.safeParse({ assignedTo: null }).success).toBe(true);
    expect(
      assignCompanyBodySchema.safeParse({ assignedTo: new mongoose.Types.ObjectId().toString() }).success,
    ).toBe(true);
    expect(assignCompanyBodySchema.safeParse({ assignedTo: 'not-an-object-id' }).success).toBe(false);
  });

  it('sanitizeCompany omits private CRM fields for Marketing Manager', () => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Royal Gold Mfg',
      website: 'https://royalgold.example',
      industry: 'Jewellery',
      location: 'Surat',
      employeeCount: 120,
      annualRevenue: mongoose.Types.Decimal128.fromString('2850000.50'),
      size: 'Medium',
      status: 'Prospect',
      intentScore: 85,
      intentLevel: 'High Intent',
      intentBreakdown: { rawPoints: 85, cappedPoints: 85 },
      assignedTo: { _id: new mongoose.Types.ObjectId(), name: 'Rep A', email: 'rep@example.com' },
      createdBy: new mongoose.Types.ObjectId(),
      isArchived: false,
      archivedAt: null,
      archivedBy: null,
      isDemoCompany: true,
      demoPublicKey: 'royal-gold',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const marketingDto = sanitizeCompany(doc, { marketingOnly: true });
    expect(marketingDto.annualRevenue).toBe('2850000.50');
    expect(marketingDto.intentScore).toBe(85);
    expect(marketingDto).not.toHaveProperty('assignedTo');
    expect(marketingDto).not.toHaveProperty('createdBy');
    expect(marketingDto).not.toHaveProperty('isArchived');
    expect(marketingDto).not.toHaveProperty('archivedAt');
    expect(marketingDto).not.toHaveProperty('archivedBy');
    expect(marketingDto).not.toHaveProperty('intentBreakdown');
    expect(marketingDto).not.toHaveProperty('isDemoCompany');
    expect(marketingDto).not.toHaveProperty('demoPublicKey');

    const fullDto = sanitizeCompany(doc, { marketingOnly: false });
    expect(fullDto.assignedTo.name).toBe('Rep A');
    expect(fullDto.intentBreakdown.rawPoints).toBe(85);
  });
});
