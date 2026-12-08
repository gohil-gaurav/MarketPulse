import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildImmutableEventFingerprint } from '../../services/activity.service.js';
import { issueVisitorToken, verifyVisitorToken } from '../../utils/visitorToken.js';
import {
  createActivityBodySchema,
  linkVisitorBodySchema,
  listActivitiesQuerySchema,
} from '../../validators/activity.validator.js';

describe('MP-033/MP-034 Visitor Token, Activity Validators & SAFE-02 Unit Tests', () => {
  const secret = 'test-secret-key-at-least-32-characters-long!!';
  const visitorId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const eventId = crypto.randomUUID();

  it('issues and verifies HMAC visitor tokens and rejects tampered, cross-visitor, or expired tokens', () => {
    const now = Date.now();
    const { visitorToken } = issueVisitorToken({ visitorId, secret, ttlMs: 60_000, now });

    const verified = verifyVisitorToken({ visitorId, visitorToken, secret, now: now + 1000 });
    expect(verified.visitorId).toBe(visitorId);

    // Cross-visitor substitution
    expect(() =>
      verifyVisitorToken({
        visitorId: crypto.randomUUID(),
        visitorToken,
        secret,
        now: now + 1000,
      }),
    ).toThrow(/does not match/);

    // Tampered signature
    const tampered = `${visitorToken.slice(0, -4)}AAAA`;
    expect(() =>
      verifyVisitorToken({ visitorId, visitorToken: tampered, secret, now: now + 1000 }),
    ).toThrow(/signature/);

    // Expired token
    expect(() =>
      verifyVisitorToken({ visitorId, visitorToken, secret, now: now + 120_000 }),
    ).toThrow(/expired/);
  });

  it('enforces event/page consistency, strict metadata allowlist, and rejects mass assignment', () => {
    const validHome = createActivityBodySchema.safeParse({
      eventId,
      visitorId,
      visitorToken: 'a'.repeat(32),
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(validHome.success).toBe(true);

    const mismatchedPage = createActivityBodySchema.safeParse({
      eventId,
      visitorId,
      visitorToken: 'a'.repeat(32),
      sessionId,
      eventType: 'Pricing Page Visit',
      visitedPage: '/product',
    });
    expect(mismatchedPage.success).toBe(false);

    const injectedCompanyId = createActivityBodySchema.safeParse({
      eventId,
      visitorId,
      visitorToken: 'a'.repeat(32),
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      companyId: '675500000000000000000011',
    });
    expect(injectedCompanyId.success).toBe(false);

    const injectedMetadata = createActivityBodySchema.safeParse({
      eventId,
      visitorId,
      visitorToken: 'a'.repeat(32),
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      metadata: {
        convertedLeadId: '675500000000000000000011',
      },
    });
    expect(injectedMetadata.success).toBe(false);

    const missingEnquiryFields = createActivityBodySchema.safeParse({
      eventId,
      visitorId,
      visitorToken: 'a'.repeat(32),
      sessionId,
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      metadata: { enquiryName: 'Aarav' },
    });
    expect(missingEnquiryFields.success).toBe(false);

    const badLink = linkVisitorBodySchema.safeParse({
      visitorId,
      visitorToken: 'a'.repeat(32),
      publicCompanyKey: 'Invalid Key!',
    });
    expect(badLink.success).toBe(false);

    const overLimit = listActivitiesQuerySchema.safeParse({ limit: 51 });
    expect(overLimit.success).toBe(false);
  });

  it('produces an immutable event fingerprint across unlinked-to-linked state transitions and detects attribution conflicts (SAFE-02 / ACT-03)', () => {
    const campaignA = '675500000000000000000021';
    const campaignB = '675500000000000000000022';

    const beforeLink = buildImmutableEventFingerprint({
      visitorId,
      sessionId,
      eventType: 'Brochure Download',
      visitedPage: '/product',
      campaignId: campaignA,
      metadata: {
        brochureName: 'jewellery-erp-brochure.pdf',
        requestedCampaignId: campaignA,
        requestedPublicCompanyKey: '',
      },
    });

    const afterLink = buildImmutableEventFingerprint({
      visitorId,
      sessionId,
      eventType: 'Brochure Download',
      visitedPage: '/product',
      campaignId: null, // cleared by link-visitor if company is not in campaign
      publicCompanyKey: 'aurum-demo', // added by link-visitor
      metadata: {
        brochureName: 'jewellery-erp-brochure.pdf',
        simulatedCompanyLabel: 'Aurum Jewels Demo',
        campaignAttributionVerified: false,
        convertedLeadId: '675500000000000000000011',
        requestedCampaignId: campaignA,
        requestedPublicCompanyKey: '',
      },
    });

    expect(afterLink).toBe(beforeLink);

    const conflictingCampaignRetry = buildImmutableEventFingerprint({
      visitorId,
      sessionId,
      eventType: 'Brochure Download',
      visitedPage: '/product',
      campaignId: campaignB,
      metadata: { brochureName: 'jewellery-erp-brochure.pdf' },
    });
    expect(conflictingCampaignRetry).not.toBe(beforeLink);
  });
});
