import { describe, expect, it } from 'vitest';
import {
  classifyIntentScore,
  computeIntentBreakdown,
  getPointsForEventType,
} from '../../services/intent.service.js';

describe('MP-037 / MP-039 Intent Scoring Rules & Classification Unit Tests', () => {
  it('assigns exact approved points to all 6 official event types and rejects unknown events', () => {
    expect(getPointsForEventType('Homepage Visit')).toBe(5);
    expect(getPointsForEventType('Product Page Visit')).toBe(10);
    expect(getPointsForEventType('Pricing Page Visit')).toBe(20);
    expect(getPointsForEventType('Brochure Download')).toBe(15);
    expect(getPointsForEventType('Contact Form Submission')).toBe(30);
    expect(getPointsForEventType('Repeated Visit')).toBe(10);

    expect(() => getPointsForEventType('Unknown Event')).toThrow(/Unknown activity event type/);
  });

  it('produces 80 points (High Intent) for the official 5-event example', () => {
    const result = computeIntentBreakdown([
      { eventType: 'Homepage Visit' },
      { eventType: 'Product Page Visit' },
      { eventType: 'Pricing Page Visit' },
      { eventType: 'Brochure Download' },
      { eventType: 'Contact Form Submission' },
    ]);

    expect(result.intentScore).toBe(80);
    expect(result.intentLevel).toBe('High Intent');
    expect(result.intentBreakdown).toMatchObject({
      homepageVisits: 1,
      productVisits: 1,
      pricingVisits: 1,
      brochureDownloads: 1,
      contactSubmissions: 1,
      repeatedVisits: 0,
      rawPoints: 80,
      cappedPoints: 80,
    });
  });

  it('enforces exact classification boundaries (0, 39, 40, 69, 70, 100) and caps score at 100', () => {
    expect(classifyIntentScore(0)).toBe('Low Intent');
    expect(classifyIntentScore(39)).toBe('Low Intent');
    expect(classifyIntentScore(40)).toBe('Medium Intent');
    expect(classifyIntentScore(69)).toBe('Medium Intent');
    expect(classifyIntentScore(70)).toBe('High Intent');
    expect(classifyIntentScore(100)).toBe('High Intent');

    const capped = computeIntentBreakdown([
      { eventType: 'Contact Form Submission' }, // 30
      { eventType: 'Contact Form Submission' }, // 60
      { eventType: 'Contact Form Submission' }, // 90
      { eventType: 'Pricing Page Visit' }, // 110
      { eventType: 'Repeated Visit' }, // 120
    ]);

    expect(capped.intentBreakdown.rawPoints).toBe(120);
    expect(capped.intentBreakdown.cappedPoints).toBe(100);
    expect(capped.intentScore).toBe(100);
    expect(capped.intentLevel).toBe('High Intent');
  });
});
