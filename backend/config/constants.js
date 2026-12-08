export const USER_RECORD_TYPES = Object.freeze(['user', 'system_settings']);

export const USER_ROLES = Object.freeze([
  'Admin',
  'Sales Manager',
  'Sales Representative',
  'Marketing Manager',
]);

export const COMPANY_SIZES = Object.freeze(['Small', 'Medium', 'Large']);

export const COMPANY_STATUSES = Object.freeze(['Prospect', 'Customer', 'Inactive']);

export const INTENT_LEVELS = Object.freeze(['Low Intent', 'Medium Intent', 'High Intent']);

export const LEAD_STAGES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
]);

export const ACTIVITY_EVENT_TYPES = Object.freeze([
  'Homepage Visit',
  'Product Page Visit',
  'Pricing Page Visit',
  'Brochure Download',
  'Contact Form Submission',
  'Repeated Visit',
]);

export const INTENT_EVENT_WEIGHTS = Object.freeze({
  'Homepage Visit': 5,
  'Product Page Visit': 10,
  'Pricing Page Visit': 20,
  'Brochure Download': 15,
  'Contact Form Submission': 30,
  'Repeated Visit': 10,
});

export const ACTIVITY_IDENTITY_SOURCES = Object.freeze([
  'unlinked_anonymous',
  'simulated_demo_selector',
  'demo_association_form',
]);

export const ACTIVITY_PROCESSING_STATUSES = Object.freeze([
  'unlinked',
  'pending_processing',
  'completed',
  'failed_retryable',
]);

export const CAMPAIGN_STATUSES = Object.freeze(['Draft', 'Active', 'Completed']);

export const CAMPAIGN_TARGET_METRICS = Object.freeze(['converted_leads', 'enquiries']);

export const TASK_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

export const NOTIFICATION_TYPES = Object.freeze([
  'HIGH_INTENT_COMPANY',
  'LEAD_ASSIGNED',
  'TASK_DUE_SOON',
  'LEAD_STATUS_CHANGED',
  'CAMPAIGN_TARGET_REACHED',
]);

export const NOTIFICATION_ENTITY_TYPES = Object.freeze([
  'Company',
  'Lead',
  'Task',
  'Campaign',
]);

export const EXPECTED_DB_NAMES = Object.freeze({
  development: 'marketpulse_dev',
  test: 'marketpulse_test',
  production: 'marketpulse_prod',
});

export const MAX_ACTIVE_SESSIONS = 20;
export const JWT_EXPIRES_IN_SECONDS = 1800; // 30 minutes (DEC-020)
export const JWT_ALGORITHM = 'HS256';
export const BCRYPT_MIN_PASSWORD_LENGTH = 8;
export const BCRYPT_MAX_PASSWORD_BYTES = 72;
export const DEFAULT_BCRYPT_SALT_ROUNDS = 10;

export const DEFAULT_ORGANIZATION_NAME = 'MarketPulse';
export const DEFAULT_REMINDER_WINDOW_HOURS = 24;
export const REMINDER_WINDOW_MIN_HOURS = 1;
export const REMINDER_WINDOW_MAX_HOURS = 168;

export const BASELINE_INTENT_SCORING_RULES = Object.freeze({
  cap: 100,
  events: Object.freeze([
    Object.freeze({ eventType: 'Homepage Visit', points: 5 }),
    Object.freeze({ eventType: 'Product Page Visit', points: 10 }),
    Object.freeze({ eventType: 'Pricing Page Visit', points: 20 }),
    Object.freeze({ eventType: 'Brochure Download', points: 15 }),
    Object.freeze({ eventType: 'Contact Form Submission', points: 30 }),
    Object.freeze({ eventType: 'Repeated Visit', points: 10 }),
  ]),
  bands: Object.freeze([
    Object.freeze({ level: 'Low Intent', min: 0, max: 39 }),
    Object.freeze({ level: 'Medium Intent', min: 40, max: 69 }),
    Object.freeze({ level: 'High Intent', min: 70, max: 100 }),
  ]),
});

export const MAX_MONETARY_INR = 1_000_000_000_000;
export const REQUEST_BODY_LIMIT = '100kb';
