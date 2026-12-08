import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { pingDatabase, syncAllModelIndexes } from '../../config/db.js';
import {
  Activity,
  ALL_MODELS,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  SYSTEM_SETTINGS_FILTER,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../../models/index.js';
import { toDecimal128 } from '../../utils/decimal.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

const VALID_BCRYPT = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

describe('MP-014 Live Atlas Connectivity, Indexes, Validation & VER-02 Transactions', () => {
  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes(ALL_MODELS);
  }, 30_000);

  beforeEach(async () => {
    if (mongoose.connection.name !== 'marketpulse_test') {
      throw new Error(`Refusing cleanup outside marketpulse_test (got ${mongoose.connection.name})`);
    }
    await Promise.all(ALL_MODELS.map((Model) => Model.deleteMany({})));
  });

  afterAll(async () => {
    if (mongoose.connection.name === 'marketpulse_test') {
      await Promise.all(ALL_MODELS.map((Model) => Model.deleteMany({})));
    }
    await disconnectTestDatabase();
  });

  it('connects to isolated marketpulse_test database, pings cluster, and verifies indexes across all 9 models', async () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe('marketpulse_test');

    const pingResult = await pingDatabase();
    expect(pingResult.ok).toBe(1);

    const indexSummary = await syncAllModelIndexes(ALL_MODELS);
    expect(indexSummary).toHaveLength(9);
    for (const item of indexSummary) {
      expect(item.indexCount).toBeGreaterThanOrEqual(2);
    }
  });

  it('enforces SAFE-05 recordType isolation and partial/compound unique constraints', async () => {
    const admin = await User.create({
      recordType: 'user',
      name: 'Test Admin',
      email: 'admin@marketpulse.test',
      passwordHash: VALID_BCRYPT,
      role: 'Admin',
    });

    const settings = await User.create({
      recordType: 'system_settings',
      settingsKey: 'global',
      systemSettings: {
        organizationName: 'MarketPulse Test Org',
        reminderWindowHours: 24,
        adminGuardVersion: 0,
        updatedBy: admin._id,
      },
    });

    // Duplicate user email rejected
    await expect(
      User.create({
        recordType: 'user',
        name: 'Duplicate Admin',
        email: 'admin@marketpulse.test',
        passwordHash: VALID_BCRYPT,
        role: 'Sales Representative',
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Duplicate settings singleton rejected
    await expect(
      User.create({
        recordType: 'system_settings',
        settingsKey: 'global',
        systemSettings: {
          organizationName: 'Second Settings',
          reminderWindowHours: 12,
        },
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // SAFE-05 explicit filter & defense-in-depth hook exclude system_settings
    const explicitUsers = await User.find(USER_RECORD_FILTER).lean();
    expect(explicitUsers).toHaveLength(1);
    expect(explicitUsers[0]._id.toString()).toBe(admin._id.toString());

    const implicitUsers = await User.find({}).lean();
    expect(implicitUsers).toHaveLength(1);

    const aggUsers = await User.aggregate([{ $project: { recordType: 1 } }]);
    expect(aggUsers).toHaveLength(1);
    expect(aggUsers[0].recordType).toBe('user');

    const fetchedSettings = await User.findOne(SYSTEM_SETTINGS_FILTER).lean();
    expect(fetchedSettings._id.toString()).toBe(settings._id.toString());

    // Demo company partial unique key vs multiple non-demo companies without demoPublicKey
    const demo1 = await Company.create({
      name: 'Demo Aurum',
      industry: 'Jewellery',
      location: 'Mumbai',
      employeeCount: 100,
      annualRevenue: toDecimal128('5000000.00'),
      size: 'Large',
      isDemoCompany: true,
      demoPublicKey: 'demo-aurum',
      createdBy: admin._id,
    });
    await Company.create({
      name: 'Private Jeweller A',
      industry: 'Jewellery',
      location: 'Surat',
      employeeCount: 40,
      annualRevenue: toDecimal128('1200000.00'),
      size: 'Medium',
      isDemoCompany: false,
      createdBy: admin._id,
    });
    await Company.create({
      name: 'Private Jeweller B',
      industry: 'Jewellery',
      location: 'Jaipur',
      employeeCount: 20,
      annualRevenue: toDecimal128('800000.00'),
      size: 'Small',
      isDemoCompany: false,
      createdBy: admin._id,
    });
    await expect(
      Company.create({
        name: 'Demo Duplicate Key',
        industry: 'Jewellery',
        location: 'Delhi',
        employeeCount: 50,
        annualRevenue: toDecimal128('2000000.00'),
        size: 'Medium',
        isDemoCompany: true,
        demoPublicKey: 'demo-aurum',
        createdBy: admin._id,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Contact unique per company
    const contact = await Contact.create({
      firstName: 'Aarav',
      lastName: 'Shah',
      email: 'aarav@aurum.test',
      phone: '+91 98765 00001',
      designation: 'Director',
      companyId: demo1._id,
      createdBy: admin._id,
    });
    await expect(
      Contact.create({
        firstName: 'Aarav',
        lastName: 'Duplicate',
        email: 'aarav@aurum.test',
        phone: '+91 98765 00002',
        designation: 'VP',
        companyId: demo1._id,
        createdBy: admin._id,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Activity unique eventId & Lead partial unique sourceActivityId
    const act1 = await Activity.create({
      eventId: '11111111-1111-4111-8111-111111111111',
      companyId: demo1._id,
      visitorId: '22222222-2222-4222-8222-222222222222',
      sessionId: 'sess_test_01',
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      identitySource: 'demo_association_form',
      isSimulatedIdentity: true,
    });
    await expect(
      Activity.create({
        eventId: '11111111-1111-4111-8111-111111111111',
        visitorId: '22222222-2222-4222-8222-222222222222',
        sessionId: 'sess_test_01',
        eventType: 'Homepage Visit',
        visitedPage: '/',
      }),
    ).rejects.toMatchObject({ code: 11000 });

    await Lead.create({
      title: 'Normal Lead 1',
      companyId: demo1._id,
      contactId: contact._id,
      assignedTo: admin._id,
      createdBy: admin._id,
    });
    await Lead.create({
      title: 'Normal Lead 2',
      companyId: demo1._id,
      contactId: contact._id,
      assignedTo: admin._id,
      createdBy: admin._id,
    });
    await Lead.create({
      title: 'Enquiry Lead 1',
      companyId: demo1._id,
      contactId: contact._id,
      assignedTo: admin._id,
      sourceActivityId: act1._id,
      createdBy: admin._id,
    });
    await expect(
      Lead.create({
        title: 'Enquiry Lead Duplicate',
        companyId: demo1._id,
        contactId: contact._id,
        assignedTo: admin._id,
        sourceActivityId: act1._id,
        createdBy: admin._id,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Campaign & CampaignAccount unique pair
    const campaign = await Campaign.create({
      name: 'Q4 Jewellery Drive',
      description: 'Campaign targeting Indian jewellery enterprises',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 60,
      startDate: new Date('2026-12-01T00:00:00Z'),
      endDate: new Date('2026-12-31T23:59:59Z'),
      createdBy: admin._id,
    });
    await CampaignAccount.create({
      campaignId: campaign._id,
      companyId: demo1._id,
      addedBy: admin._id,
      intentScoreAtSelection: 70,
    });
    await expect(
      CampaignAccount.create({
        campaignId: campaign._id,
        companyId: demo1._id,
        addedBy: admin._id,
        intentScoreAtSelection: 70,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Notification unique dedupeKey
    await Notification.create({
      recipientId: admin._id,
      type: 'HIGH_INTENT_COMPANY',
      title: 'High Intent',
      message: 'Demo Aurum crossed 70.',
      entityType: 'Company',
      entityId: demo1._id,
      dedupeKey: `high_intent:${demo1._id}:above70:${admin._id}`,
    });
    await expect(
      Notification.create({
        recipientId: admin._id,
        type: 'HIGH_INTENT_COMPANY',
        title: 'High Intent Duplicate',
        message: 'Duplicate alert.',
        entityType: 'Company',
        entityId: demo1._id,
        dedupeKey: `high_intent:${demo1._id}:above70:${admin._id}`,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // Task creation succeeds with companyId
    const task = await Task.create({
      title: 'Call Demo Aurum',
      assignedTo: admin._id,
      companyId: demo1._id,
      dueDate: new Date('2026-12-15T10:00:00Z'),
      createdBy: admin._id,
    });
    expect(task.status).toBe('Pending');
  });

  it('VER-02: verifies multi-document transaction commit and rollback in marketpulse_test', async () => {
    const admin = await User.create({
      recordType: 'user',
      name: 'TX Admin',
      email: 'tx-admin@marketpulse.test',
      passwordHash: VALID_BCRYPT,
      role: 'Admin',
    });

    const company = await Company.create({
      name: 'TX Jewellery Co',
      industry: 'Jewellery',
      location: 'Mumbai',
      employeeCount: 75,
      annualRevenue: toDecimal128('3200000.00'),
      size: 'Medium',
      intentScore: 55,
      intentLevel: 'Medium Intent',
      createdBy: admin._id,
    });

    // 1. Controlled Multi-Document Transaction COMMIT
    const commitSession = await mongoose.startSession();
    try {
      await commitSession.withTransaction(async () => {
        await Activity.create(
          [
            {
              eventId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              companyId: company._id,
              visitorId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              sessionId: 'sess_tx_commit',
              eventType: 'Pricing Page Visit',
              visitedPage: '/pricing',
              processingStatus: 'completed',
              scoredPoints: 20,
              processedAt: new Date(),
            },
          ],
          { session: commitSession },
        );

        await Company.updateOne(
          { _id: company._id },
          {
            $set: {
              intentScore: 75,
              intentLevel: 'High Intent',
              'intentBreakdown.pricingVisits': 1,
              'intentBreakdown.rawPoints': 75,
              'intentBreakdown.cappedPoints': 75,
            },
          },
          { session: commitSession },
        );

        await Notification.updateOne(
          { dedupeKey: `high_intent:${company._id}:above70:${admin._id}` },
          {
            $setOnInsert: {
              recipientId: admin._id,
              type: 'HIGH_INTENT_COMPANY',
              title: 'High Intent Account',
              message: 'TX Jewellery Co reached 75 points.',
              entityType: 'Company',
              entityId: company._id,
              dedupeKey: `high_intent:${company._id}:above70:${admin._id}`,
            },
          },
          { upsert: true, session: commitSession },
        );
      });
    } finally {
      await commitSession.endSession();
    }

    const committedCompany = await Company.findById(company._id).lean();
    const committedActivity = await Activity.findOne({
      eventId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    }).lean();
    const committedNotif = await Notification.findOne({
      dedupeKey: `high_intent:${company._id}:above70:${admin._id}`,
    }).lean();

    expect(committedCompany.intentScore).toBe(75);
    expect(committedCompany.intentLevel).toBe('High Intent');
    expect(committedActivity.processingStatus).toBe('completed');
    expect(committedNotif).not.toBeNull();

    // 2. Controlled Multi-Document Transaction ROLLBACK
    const rollbackSession = await mongoose.startSession();
    let capturedTxError = null;
    try {
      await rollbackSession.withTransaction(async () => {
        await Activity.create(
          [
            {
              eventId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
              companyId: company._id,
              visitorId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              sessionId: 'sess_tx_rollback',
              eventType: 'Contact Form Submission',
              visitedPage: '/contact',
              processingStatus: 'completed',
              scoredPoints: 30,
              processedAt: new Date(),
            },
          ],
          { session: rollbackSession },
        );

        await Company.updateOne(
          { _id: company._id },
          { $set: { intentScore: 100 } },
          { session: rollbackSession },
        );

        throw new Error('SIMULATED_TX_FAILURE');
      });
    } catch (err) {
      capturedTxError = err;
    } finally {
      await rollbackSession.endSession();
    }

    expect(capturedTxError?.message).toBe('SIMULATED_TX_FAILURE');

    const postRollbackCompany = await Company.findById(company._id).lean();
    const abortedActivity = await Activity.findOne({
      eventId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    }).lean();

    expect(postRollbackCompany.intentScore).toBe(75);
    expect(abortedActivity).toBeNull();
  }, 30_000);
});
