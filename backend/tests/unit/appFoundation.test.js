import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { validateEnv, extractMongoDbName, parseCorsOrigins } from '../../config/env.js';
import { toDecimal128, decimal128ToFixedString } from '../../utils/decimal.js';
import { redactString, sanitizeMeta } from '../../utils/logger.js';
import {
  Activity,
  ALL_MODELS,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  Task,
  User,
} from '../../models/index.js';

const VALID_BCRYPT = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
const SAMPLE_OID = new mongoose.Types.ObjectId();

describe('MP-013 Environment & Utilities Unit Tests', () => {
  it('validates development env and extracts database names cleanly', () => {
    const cfg = validateEnv({
      NODE_ENV: 'development',
      PORT: '5050',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/marketpulse_dev?retryWrites=true',
      CORS_ORIGINS: 'http://localhost:5173, http://localhost:5174',
      JWT_SECRET: 'test-jwt-secret-at-least-32-chars-long',
    });

    expect(cfg.nodeEnv).toBe('development');
    expect(cfg.port).toBe(5050);
    expect(cfg.expectedDbName).toBe('marketpulse_dev');
    expect(cfg.corsOrigins).toEqual(['http://localhost:5173', 'http://localhost:5174']);
    expect(extractMongoDbName(cfg.mongoUri)).toBe('marketpulse_dev');
  });

  it('rejects missing or non-isolated database names', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'test',
        MONGODB_TEST_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/marketpulse_dev',
        JWT_SECRET: 'test-jwt-secret-at-least-32-chars-long',
      }),
    ).toThrow(/marketpulse_test/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/marketpulse_dev',
        CORS_ORIGINS: 'https://marketpulse.example.com',
        JWT_SECRET: 'test-jwt-secret-at-least-32-chars-long',
      }),
    ).toThrow(/marketpulse_prod/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/marketpulse_dev',
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('rejects invalid CORS origins', () => {
    expect(() => parseCorsOrigins('ftp://bad.example.com')).toThrow(/Unsupported CORS origin/);
    expect(() => parseCorsOrigins('not-a-url')).toThrow(/Invalid CORS origin/);
  });

  it('handles Decimal128 conversion and formatting without precision loss', () => {
    const dec = toDecimal128('1250000.75', 'annualRevenue');
    expect(dec).toBeInstanceOf(mongoose.Types.Decimal128);
    expect(decimal128ToFixedString(dec)).toBe('1250000.75');
    expect(() => toDecimal128('-10', 'annualRevenue')).toThrow();
    expect(() => toDecimal128('10.123', 'annualRevenue')).toThrow();
  });

  it('redacts MongoDB URIs, Bearer tokens, and sensitive keys in logs', () => {
    const msg = 'Failed connecting mongodb+srv://admin:supersecret@cluster0.mongodb.net/marketpulse_dev';
    expect(redactString(msg)).not.toContain('supersecret');
    expect(redactString(msg)).toContain('[REDACTED]');

    const cleaned = sanitizeMeta({
      password: 'plain',
      MONGODB_URI: 'mongodb+srv://u:p@host/db',
      safeField: 'ok',
    });
    expect(cleaned).toEqual({
      password: '[REDACTED]',
      MONGODB_URI: '[REDACTED]',
      safeField: 'ok',
    });
  });
});

describe('MP-014 Schema Validation Unit Tests (All 9 Models)', () => {
  it('loads all 9 official Mongoose models', () => {
    expect(ALL_MODELS).toHaveLength(9);
    expect(ALL_MODELS.map((m) => m.modelName)).toEqual([
      'User',
      'Company',
      'Contact',
      'Lead',
      'Activity',
      'Campaign',
      'CampaignAccount',
      'Task',
      'Notification',
    ]);
  });

  it('enforces conditional User vs system_settings validation', async () => {
    const validUser = new User({
      recordType: 'user',
      name: 'Asha Mehta',
      email: 'asha@marketpulse.example',
      passwordHash: VALID_BCRYPT,
      role: 'Sales Representative',
      managerId: SAMPLE_OID,
    });
    await expect(validUser.validate()).resolves.toBeUndefined();

    const managerWithManagerId = new User({
      recordType: 'user',
      name: 'Vikram Rao',
      email: 'vikram@marketpulse.example',
      passwordHash: VALID_BCRYPT,
      role: 'Sales Manager',
      managerId: SAMPLE_OID,
    });
    await expect(managerWithManagerId.validate()).rejects.toThrow(/managerId/);

    const validSettings = new User({
      recordType: 'system_settings',
      settingsKey: 'global',
      systemSettings: {
        organizationName: 'MarketPulse Jewellery ERP',
        reminderWindowHours: 24,
        adminGuardVersion: 0,
      },
    });
    await expect(validSettings.validate()).resolves.toBeUndefined();
    expect(validSettings.role).toBeUndefined();
    expect(validSettings.isActive).toBeUndefined();
  });

  it('validates Company, Contact, Lead, Activity, Campaign, CampaignAccount, Task, and Notification schemas', async () => {
    const company = new Company({
      name: 'Aurum Jewels Pvt Ltd',
      website: 'https://aurumjewels.example',
      industry: 'Jewellery',
      location: 'Mumbai, India',
      employeeCount: 120,
      annualRevenue: toDecimal128('4500000.50'),
      size: 'Large',
      isDemoCompany: true,
      demoPublicKey: 'demo-aurum-jewels',
      createdBy: SAMPLE_OID,
    });
    await expect(company.validate()).resolves.toBeUndefined();

    const badDemoCompany = new Company({
      name: 'Private Co',
      industry: 'Jewellery',
      location: 'Surat',
      employeeCount: 25,
      annualRevenue: toDecimal128('100000'),
      size: 'Small',
      isDemoCompany: false,
      demoPublicKey: 'should-fail',
      createdBy: SAMPLE_OID,
    });
    await expect(badDemoCompany.validate()).rejects.toThrow(/demoPublicKey/);

    const contact = new Contact({
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul@aurumjewels.example',
      phone: '+91 98200 11223',
      designation: 'Managing Director',
      companyId: SAMPLE_OID,
      createdBy: SAMPLE_OID,
    });
    await expect(contact.validate()).resolves.toBeUndefined();

    const lead = new Lead({
      title: 'Multi-Store ERP Rollout',
      companyId: SAMPLE_OID,
      contactId: SAMPLE_OID,
      assignedTo: SAMPLE_OID,
      estimatedValue: toDecimal128('850000.25'),
      createdBy: SAMPLE_OID,
    });
    await expect(lead.validate()).resolves.toBeUndefined();

    const activity = new Activity({
      eventId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      visitorId: 'f47ac10b-58cc-4372-a567-0e02b2c3d480',
      sessionId: 'sess_12345678',
      eventType: 'Pricing Page Visit',
      visitedPage: '/pricing',
    });
    await expect(activity.validate()).resolves.toBeUndefined();

    const badCampaign = new Campaign({
      name: 'Q4 Jewellery Drive',
      description: 'Target medium and large jewellery firms in India',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 60,
      startDate: new Date('2026-12-20T00:00:00Z'),
      endDate: new Date('2026-12-10T00:00:00Z'),
      createdBy: SAMPLE_OID,
    });
    await expect(badCampaign.validate()).rejects.toThrow(/endDate/);

    const campaignAccount = new CampaignAccount({
      campaignId: SAMPLE_OID,
      companyId: SAMPLE_OID,
      addedBy: SAMPLE_OID,
      intentScoreAtSelection: 75,
    });
    await expect(campaignAccount.validate()).resolves.toBeUndefined();

    const badTask = new Task({
      title: 'Follow up on ERP quote',
      assignedTo: SAMPLE_OID,
      dueDate: new Date('2026-12-12T10:00:00Z'),
      createdBy: SAMPLE_OID,
    });
    await expect(badTask.validate()).rejects.toThrow(/companyId/);

    const notification = new Notification({
      recipientId: SAMPLE_OID,
      type: 'HIGH_INTENT_COMPANY',
      title: 'High Intent Account',
      message: 'Aurum Jewels crossed 70 intent points.',
      entityType: 'Company',
      entityId: SAMPLE_OID,
      dedupeKey: `high_intent:${SAMPLE_OID}:above70:${SAMPLE_OID}`,
    });
    await expect(notification.validate()).resolves.toBeUndefined();
  });
});
