import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  createContactBodySchema,
  listContactsQuerySchema,
  updateContactBodySchema,
} from '../../validators/contact.validator.js';
import {
  addLeadNoteBodySchema,
  assignLeadBodySchema,
  createLeadBodySchema,
  listLeadsQuerySchema,
  updateLeadBodySchema,
} from '../../validators/lead.validator.js';
import { validateLeadTransition } from '../../services/lead.service.js';
import { decimal128ToFixedString } from '../../utils/decimal.js';

describe('MP-027/MP-029 Contact & Lead Validators, Transitions & SAFE-07 Unit Tests', () => {
  const validObjectId = '675500000000000000000011';

  it('validates contact creation, query allowlists, and rejects mass assignment', () => {
    const valid = createContactBodySchema.safeParse({
      firstName: 'Aarav',
      lastName: 'Mehta',
      email: 'AARAV@Company.IN',
      phone: '+91 98200 11223',
      designation: 'VP Operations',
      companyId: validObjectId,
    });
    expect(valid.success).toBe(true);
    expect(valid.data.email).toBe('aarav@company.in');

    const massAssign = updateContactBodySchema.safeParse({
      firstName: 'Aarav',
      createdBy: validObjectId,
    });
    expect(massAssign.success).toBe(false);

    const badSort = listContactsQuerySchema.safeParse({ sortBy: '__proto__' });
    expect(badSort.success).toBe(false);
  });

  it('validates lead creation, Decimal128 boundaries, and rejects protected fields', () => {
    const valid = createLeadBodySchema.safeParse({
      title: 'JewelERP Cloud Rollout',
      companyId: validObjectId,
      contactId: validObjectId,
      assignedTo: validObjectId,
      estimatedValue: '1250000.50',
      nextFollowUpAt: '2026-12-20',
    });
    expect(valid.success).toBe(true);

    const negative = createLeadBodySchema.safeParse({
      title: 'Invalid Negative',
      companyId: validObjectId,
      contactId: validObjectId,
      estimatedValue: '-10.00',
    });
    expect(negative.success).toBe(false);

    const tooManyDecimals = createLeadBodySchema.safeParse({
      title: 'Invalid Precision',
      companyId: validObjectId,
      contactId: validObjectId,
      estimatedValue: '100.123',
    });
    expect(tooManyDecimals.success).toBe(false);

    const massAssign = updateLeadBodySchema.safeParse({
      title: 'Updated Title',
      assignedTo: validObjectId,
      convertedAt: new Date().toISOString(),
    });
    expect(massAssign.success).toBe(false);

    const badNote = addLeadNoteBodySchema.safeParse({ text: '   ' });
    expect(badNote.success).toBe(false);

    const badAssign = assignLeadBodySchema.safeParse({ assignedTo: 'not-an-id' });
    expect(badAssign.success).toBe(false);

    const maxAllowedQuery = listLeadsQuerySchema.safeParse({ limit: 50 });
    expect(maxAllowedQuery.success).toBe(true);

    const overMaxQuery = listLeadsQuerySchema.safeParse({ limit: 51 });
    expect(overMaxQuery.success).toBe(false);

    const badQuery = listLeadsQuerySchema.safeParse({ limit: 500 });
    expect(badQuery.success).toBe(false);
  });

  it('preserves Decimal128 string precision without float drift (SAFE-07)', () => {
    const d1 = mongoose.Types.Decimal128.fromString('999999999999.99');
    expect(decimal128ToFixedString(d1)).toBe('999999999999.99');

    const d2 = mongoose.Types.Decimal128.fromString('450000.5');
    expect(decimal128ToFixedString(d2)).toBe('450000.50');
  });

  it('enforces approved 7-stage lead transition graph and Lost reopening rules', () => {
    const admin = { role: 'Admin' };
    const manager = { role: 'Sales Manager' };
    const rep = { role: 'Sales Representative' };

    expect(validateLeadTransition({ actor: rep, fromStatus: 'New', toStatus: 'Contacted' })).toEqual({
      changed: true,
    });
    expect(validateLeadTransition({ actor: rep, fromStatus: 'Proposal', toStatus: 'Converted' })).toEqual({
      changed: true,
    });
    expect(validateLeadTransition({ actor: admin, fromStatus: 'Lost', toStatus: 'Qualified' })).toEqual({
      changed: true,
    });
    expect(validateLeadTransition({ actor: manager, fromStatus: 'Lost', toStatus: 'Qualified' })).toEqual({
      changed: true,
    });

    expect(() =>
      validateLeadTransition({ actor: rep, fromStatus: 'New', toStatus: 'Converted' }),
    ).toThrow(/not allowed/);
    expect(() =>
      validateLeadTransition({ actor: admin, fromStatus: 'Converted', toStatus: 'Lost' }),
    ).toThrow(/terminal/);
    expect(() =>
      validateLeadTransition({ actor: rep, fromStatus: 'Lost', toStatus: 'Qualified' }),
    ).toThrow(/reopen/);
  });
});
