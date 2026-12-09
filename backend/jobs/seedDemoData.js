import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import {
  DEFAULT_BCRYPT_SALT_ROUNDS,
  DEFAULT_ORGANIZATION_NAME,
  DEFAULT_REMINDER_WINDOW_HOURS,
  EXPECTED_DB_NAMES,
  INTENT_EVENT_WEIGHTS,
  LEAD_STAGES,
} from '../config/constants.js';
import { connectDatabase, disconnectDatabase, syncAllModelIndexes } from '../config/db.js';
import { extractMongoDbName, getEnv, loadEnvironmentFile } from '../config/env.js';
import { runReminderSweep } from './reminder.job.js';
import {
  ALL_MODELS,
  Activity,
  ACTIVITY_RECORD_FILTER,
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
} from '../models/index.js';
import { computeCampaignMetrics } from '../services/campaign.service.js';
import {
  computeIntentBreakdown,
  persistHighIntentNotificationsInTx,
} from '../services/intent.service.js';
import { resolveLeadStatusRecipients } from '../services/notification.service.js';
import { toDecimal128 } from '../utils/decimal.js';
import { hashPassword, validatePasswordInput } from '../utils/password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MANIFEST_PATH = path.join(__dirname, '.seed-demo-manifest.json');

const SEED_NUMBER = 20261209;
const IST_OFFSET_MS = 330 * 60 * 1000;

export const STORAGE_BUDGET = Object.freeze({
  atlasFreeTierBytes: 512 * 1024 * 1024,
  targetMinBytes: 5 * 1024 * 1024,
  targetMaxBytes: 15 * 1024 * 1024,
  maxAdditionalBytes: 25 * 1024 * 1024,
  softStopAdditionalBytes: Math.floor(22.5 * 1024 * 1024),
  conservativeAtlasCeilingBytes: 100 * 1024 * 1024,
});

const ESTIMATED_DOC_BYTES = Object.freeze({
  users: { bson: 520, index: 480 },
  companies: { bson: 720, index: 680 },
  contacts: { bson: 320, index: 340 },
  leads: { bson: 680, index: 620 },
  activities: { bson: 460, index: 580 },
  campaigns: { bson: 560, index: 360 },
  campaignaccounts: { bson: 240, index: 320 },
  tasks: { bson: 380, index: 360 },
  notifications: { bson: 420, index: 420 },
});

function createRng(seed = SEED_NUMBER) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicUuidV4(rng) {
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    bytes[i] = Math.floor(rng() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function formatMb(bytes) {
  return Number((bytes / (1024 * 1024)).toFixed(3));
}

export async function assertSafeDatabaseEnvironment({ rawEnv = process.env, allowAtlas = false } = {}) {
  const env = getEnv();

  if (env.nodeEnv !== 'development' || env.isProduction || env.isTest) {
    throw new Error(
      `Demo data seeder is strictly restricted to NODE_ENV=development (got "${env.nodeEnv}").`,
    );
  }

  const dbFromUri = extractMongoDbName(env.mongoUri);
  if (
    env.expectedDbName !== EXPECTED_DB_NAMES.development ||
    dbFromUri !== EXPECTED_DB_NAMES.development
  ) {
    throw new Error(
      `Refusing execution against unauthorized database "${dbFromUri || env.expectedDbName}". Only "${EXPECTED_DB_NAMES.development}" is permitted.`,
    );
  }

  if (env.mongoUri.startsWith('mongodb+srv://') && !allowAtlas) {
    throw new Error(
      'Refusing to connect to or modify MongoDB Atlas during local-only batch.',
    );
  }

  const enabledFlag = String(rawEnv.ENABLE_DEMO_ACCOUNTS ?? '').trim().toLowerCase();
  if (enabledFlag !== 'true') {
    throw new Error(
      'Demo data seeding requires ENABLE_DEMO_ACCOUNTS=true in local backend/.env.',
    );
  }

  const demoPassword = rawEnv.DEMO_PASSWORD || '';
  const passwordCheck = validatePasswordInput(demoPassword);
  if (!passwordCheck.valid) {
    throw new Error(`DEMO_PASSWORD invalid or missing: ${passwordCheck.message}`);
  }

  return {
    env,
    demoPassword,
    organizationName: rawEnv.ADMIN_SEED_ORG_NAME?.trim() || DEFAULT_ORGANIZATION_NAME,
  };
}

async function verifyReplicaSetPrimary(db) {
  const hello = await db.admin().command({ hello: 1 });
  if (db.databaseName !== EXPECTED_DB_NAMES.development) {
    throw new Error(`Unexpected database name "${db.databaseName}".`);
  }
  if (hello.setName !== 'rs0' || !hello.isWritablePrimary) {
    throw new Error(
      `Local replica set rs0 writable primary required (setName=${hello.setName}, isWritablePrimary=${hello.isWritablePrimary}).`,
    );
  }
  return {
    databaseName: db.databaseName,
    setName: hello.setName,
    isWritablePrimary: Boolean(hello.isWritablePrimary),
  };
}

async function inspectDatabaseState(db, uri) {
  const stats = await db.stats();
  const counts = {
    users: await User.countDocuments(USER_RECORD_FILTER),
    systemSettings: await User.countDocuments(SYSTEM_SETTINGS_FILTER),
    companies: await Company.countDocuments({}),
    contacts: await Contact.countDocuments({}),
    leads: await Lead.countDocuments({}),
    activities: await Activity.countDocuments(ACTIVITY_RECORD_FILTER),
    visitorBindings: await Activity.countDocuments({ recordType: 'visitor_binding' }),
    campaigns: await Campaign.countDocuments({}),
    campaignaccounts: await CampaignAccount.countDocuments({}),
    tasks: await Task.countDocuments({}),
    notifications: await Notification.countDocuments({}),
  };

  let clusterUsageBytes = null;
  if (uri.startsWith('mongodb+srv://')) {
    try {
      const listDb = await db.admin().listDatabases();
      if (!Array.isArray(listDb?.databases)) {
        throw new Error('Missing cluster database list');
      }
      clusterUsageBytes = listDb.databases.reduce(
        (sum, entry) => sum + Number(entry.sizeOnDisk || 0),
        0,
      );
    } catch (err) {
      throw new Error(
        `Refusing Atlas execution: unable to inspect cluster-wide storage usage (${err.message}).`,
      );
    }
  }

  return {
    counts,
    dataSize: Number(stats.dataSize || 0),
    indexSize: Number(stats.indexSize || 0),
    storageSize: Number(stats.storageSize || 0),
    totalLogicalBytes: Number(stats.dataSize || 0) + Number(stats.indexSize || 0),
    clusterUsageBytes,
  };
}

function estimatePlannedStorage(plannedAdds) {
  let estimatedBsonBytes = 0;
  let estimatedIndexBytes = 0;

  for (const [col, count] of Object.entries(plannedAdds)) {
    const unit = ESTIMATED_DOC_BYTES[col];
    if (!unit || count <= 0) continue;
    estimatedBsonBytes += unit.bson * count;
    estimatedIndexBytes += unit.index * count;
  }

  const estimatedTotalBytes = estimatedBsonBytes + estimatedIndexBytes;
  return {
    estimatedBsonBytes,
    estimatedIndexBytes,
    estimatedTotalBytes,
    estimatedBsonMB: formatMb(estimatedBsonBytes),
    estimatedIndexMB: formatMb(estimatedIndexBytes),
    estimatedTotalMB: formatMb(estimatedTotalBytes),
  };
}

function assertStorageBudget({ baseline, current, uri }) {
  const additionalData = Math.max(0, current.dataSize - baseline.dataSize);
  const additionalIndex = Math.max(0, current.indexSize - baseline.indexSize);
  const additionalTotal = additionalData + additionalIndex;

  if (additionalTotal > STORAGE_BUDGET.maxAdditionalBytes) {
    throw new Error(
      `Storage budget exceeded: additional ${formatMb(additionalTotal)} MB > ${formatMb(STORAGE_BUDGET.maxAdditionalBytes)} MB max.`,
    );
  }

  if (uri.startsWith('mongodb+srv://')) {
    if (baseline.clusterUsageBytes == null) {
      throw new Error('Cluster-wide storage usage unavailable for Atlas execution.');
    }
    const projectedCluster = baseline.clusterUsageBytes + additionalTotal;
    if (projectedCluster > STORAGE_BUDGET.conservativeAtlasCeilingBytes) {
      throw new Error(
        `Atlas conservative ceiling exceeded: ${formatMb(projectedCluster)} MB > ${formatMb(STORAGE_BUDGET.conservativeAtlasCeilingBytes)} MB.`,
      );
    }
  }

  return {
    additionalDataBytes: additionalData,
    additionalIndexBytes: additionalIndex,
    additionalTotalBytes: additionalTotal,
    approachingSoftLimit: additionalTotal >= STORAGE_BUDGET.softStopAdditionalBytes,
  };
}

// ---------- Deterministic Fixture Definitions ----------

const ADDITIONAL_USERS = [
  { key: 'mgr2', name: 'Vikram Deshmukh', email: 'vikram.deshmukh@marketpulse.example', role: 'Sales Manager', phone: '+91 98201 10002' },
  { key: 'rep1_2', name: 'Ananya Sharma', email: 'ananya.sharma@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10011', managerKey: 'salesManager' },
  { key: 'rep1_3', name: 'Karan Mehta', email: 'karan.mehta@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10012', managerKey: 'salesManager' },
  { key: 'rep1_4', name: 'Priya Nair', email: 'priya.nair@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10013', managerKey: 'salesManager' },
  { key: 'rep2_1', name: 'Arjun Kulkarni', email: 'arjun.kulkarni@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10021', managerKey: 'mgr2' },
  { key: 'rep2_2', name: 'Neha Joshi', email: 'neha.joshi@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10022', managerKey: 'mgr2' },
  { key: 'rep2_3', name: 'Siddharth Verma', email: 'siddharth.verma@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10023', managerKey: 'mgr2' },
  { key: 'rep2_4', name: 'Ritika Agarwal', email: 'ritika.agarwal@marketpulse.example', role: 'Sales Representative', phone: '+91 98201 10024', managerKey: 'mgr2' },
  { key: 'mkt2', name: 'Meera Iyer', email: 'meera.iyer@marketpulse.example', role: 'Marketing Manager', phone: '+91 98201 10031' },
  { key: 'mkt3', name: 'Raghav Kapoor', email: 'raghav.kapoor@marketpulse.example', role: 'Marketing Manager', phone: '+91 98201 10032' },
];

const INDUSTRIES = [
  'Jewellery Manufacturing',
  'Jewellery Wholesale',
  'Jewellery Retail',
  'Bullion Trading',
  'Diamond Processing',
];

const LOCATIONS = [
  'Surat',
  'Ahmedabad',
  'Rajkot',
  'Mumbai',
  'Jaipur',
  'Vadodara',
  'Delhi',
  'Chennai',
  'Kolkata',
  'Pune',
  'Hyderabad',
  'Thrissur',
];

const COMPANY_SEEDS = [
  // 2 additional public demo companies + 45 private CRM companies = 47 new (+ 3 existing = 50)
  { name: 'Navratna Bullion House (Demo)', industry: 'Bullion Trading', location: 'Ahmedabad', size: 'Large', employees: 260, revenue: '420000000.00', status: 'Prospect', isDemoCompany: true, demoPublicKey: 'navratna-bullion-demo', intentTier: 'high' },
  { name: 'Surat Solitaire Exports (Demo)', industry: 'Diamond Processing', location: 'Surat', size: 'Medium', employees: 145, revenue: '195000000.00', status: 'Prospect', isDemoCompany: true, demoPublicKey: 'surat-solitaire-demo', intentTier: 'medium' },
  { name: 'Zaveri Heritage Ornaments Pvt. Ltd.', industry: 'Jewellery Manufacturing', location: 'Mumbai', size: 'Large', employees: 340, revenue: '285000000.00', status: 'Customer', intentTier: 'high' },
  { name: 'Patel Diamond Cutters LLP', industry: 'Diamond Processing', location: 'Surat', size: 'Large', employees: 410, revenue: '360000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Saurashtra Gold Crafts', industry: 'Jewellery Manufacturing', location: 'Rajkot', size: 'Medium', employees: 125, revenue: '92000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Maharani Polki & Kundan', industry: 'Jewellery Retail', location: 'Jaipur', size: 'Medium', employees: 95, revenue: '78000000.00', status: 'Customer', intentTier: 'high' },
  { name: 'Sabarmati Bullion Syndicate', industry: 'Bullion Trading', location: 'Ahmedabad', size: 'Large', employees: 210, revenue: '510000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Baroda Silver & Gold Works', industry: 'Jewellery Wholesale', location: 'Vadodara', size: 'Small', employees: 42, revenue: '34000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Opera House Gems & Jewels', industry: 'Diamond Processing', location: 'Mumbai', size: 'Medium', employees: 160, revenue: '215000000.00', status: 'Customer', intentTier: 'high' },
  { name: 'Varachha Brilliance Diamonds', industry: 'Diamond Processing', location: 'Surat', size: 'Large', employees: 520, revenue: '445000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Rajwada Bridal Jewellery', industry: 'Jewellery Retail', location: 'Jaipur', size: 'Medium', employees: 110, revenue: '115000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Manek Chowk Gold Emporium', industry: 'Jewellery Wholesale', location: 'Ahmedabad', size: 'Medium', employees: 88, revenue: '140000000.00', status: 'Customer', intentTier: 'high' },
  { name: 'Gondal Casting & Filigree', industry: 'Jewellery Manufacturing', location: 'Rajkot', size: 'Small', employees: 48, revenue: '29500000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'South India Temple Jewels', industry: 'Jewellery Retail', location: 'Chennai', size: 'Large', employees: 290, revenue: '310000000.00', status: 'Prospect', intentTier: 'high' },
  { name: 'Karol Bagh Fine Jewellers', industry: 'Jewellery Retail', location: 'Delhi', size: 'Large', employees: 230, revenue: '265000000.00', status: 'Customer', intentTier: 'high' },

  // 19 new Medium Intent (+1 above = 20 Medium Intent)
  { name: 'Thrissur Gold Guild Pvt. Ltd.', industry: 'Jewellery Manufacturing', location: 'Thrissur', size: 'Large', employees: 275, revenue: '220000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Bowbazar Artisanal Gold', industry: 'Jewellery Manufacturing', location: 'Kolkata', size: 'Medium', employees: 130, revenue: '84000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Laxmi Road Heritage Jewels', industry: 'Jewellery Retail', location: 'Pune', size: 'Medium', employees: 76, revenue: '64000000.00', status: 'Customer', intentTier: 'medium' },
  { name: 'Katargam Diamond Polishers', industry: 'Diamond Processing', location: 'Surat', size: 'Medium', employees: 185, revenue: '175000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'CG Road Solitaire Studio', industry: 'Jewellery Retail', location: 'Ahmedabad', size: 'Small', employees: 34, revenue: '41000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Soni Bazar Chains & Bangles', industry: 'Jewellery Wholesale', location: 'Rajkot', size: 'Small', employees: 46, revenue: '52000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Alkapuri Precious Metals', industry: 'Bullion Trading', location: 'Vadodara', size: 'Medium', employees: 62, revenue: '190000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Bandra Boutique Diamonds', industry: 'Jewellery Retail', location: 'Mumbai', size: 'Small', employees: 28, revenue: '48000000.00', status: 'Customer', intentTier: 'medium' },
  { name: 'Johari Bazar Gem Exports', industry: 'Jewellery Wholesale', location: 'Jaipur', size: 'Medium', employees: 92, revenue: '89000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Mylapore Gold & Diamond', industry: 'Jewellery Retail', location: 'Chennai', size: 'Medium', employees: 85, revenue: '76000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Abids Bullion Merchants', industry: 'Bullion Trading', location: 'Hyderabad', size: 'Large', employees: 150, revenue: '390000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Chandni Chowk Silver Wholesale', industry: 'Jewellery Wholesale', location: 'Delhi', size: 'Medium', employees: 74, revenue: '68000000.00', status: 'Customer', intentTier: 'medium' },
  { name: 'Gariahat Bridal Ornaments', industry: 'Jewellery Retail', location: 'Kolkata', size: 'Small', employees: 39, revenue: '37000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Kothrud Gold Foundry', industry: 'Jewellery Manufacturing', location: 'Pune', size: 'Small', employees: 44, revenue: '33000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Mahidharpura Rough Diamonds', industry: 'Diamond Processing', location: 'Surat', size: 'Large', employees: 310, revenue: '340000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Navrangpura Hallmarking & Gold', industry: 'Bullion Trading', location: 'Ahmedabad', size: 'Small', employees: 31, revenue: '125000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Jetpur Antique Kundan', industry: 'Jewellery Manufacturing', location: 'Rajkot', size: 'Small', employees: 38, revenue: '28000000.00', status: 'Prospect', intentTier: 'medium' },
  { name: 'Sayajigunj Jewel Distributors', industry: 'Jewellery Wholesale', location: 'Vadodara', size: 'Medium', employees: 67, revenue: '74000000.00', status: 'Customer', intentTier: 'medium' },
  { name: 'Andheri Casting Tech LLP', industry: 'Jewellery Manufacturing', location: 'Mumbai', size: 'Medium', employees: 118, revenue: '112000000.00', status: 'Prospect', intentTier: 'medium' },

  // 13 new Low Intent (+2 existing demo companies = 15 Low Intent)
  { name: 'Malabar Coast Gold Craft', industry: 'Jewellery Manufacturing', location: 'Thrissur', size: 'Medium', employees: 94, revenue: '71000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Sitapura Gem Cutters', industry: 'Diamond Processing', location: 'Jaipur', size: 'Medium', employees: 112, revenue: '96000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'T Nagar Bridal Creations', industry: 'Jewellery Retail', location: 'Chennai', size: 'Small', employees: 33, revenue: '32000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Banjara Hills Fine Gems', industry: 'Jewellery Retail', location: 'Hyderabad', size: 'Small', employees: 26, revenue: '45000000.00', status: 'Inactive', intentTier: 'low' },
  { name: 'South Extension Bullion', industry: 'Bullion Trading', location: 'Delhi', size: 'Medium', employees: 58, revenue: '210000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Salt Lake Diamond Exports', industry: 'Diamond Processing', location: 'Kolkata', size: 'Small', employees: 41, revenue: '62000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Shivajinagar Bullion House', industry: 'Bullion Trading', location: 'Pune', size: 'Small', employees: 24, revenue: '110000000.00', status: 'Inactive', intentTier: 'low' },
  { name: 'Vesu Luxury Jewellers', industry: 'Jewellery Retail', location: 'Surat', size: 'Small', employees: 36, revenue: '39000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Sindhu Bhavan Precious Metals', industry: 'Bullion Trading', location: 'Ahmedabad', size: 'Medium', employees: 54, revenue: '175000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Kalawad Road Gold Mart', industry: 'Jewellery Wholesale', location: 'Rajkot', size: 'Small', employees: 29, revenue: '26000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'Fatehgunj Heritage Ornaments', industry: 'Jewellery Retail', location: 'Vadodara', size: 'Small', employees: 22, revenue: '19500000.00', status: 'Inactive', intentTier: 'low' },
  { name: 'Kalba Devi Silver & Gold', industry: 'Jewellery Wholesale', location: 'Mumbai', size: 'Medium', employees: 82, revenue: '104000000.00', status: 'Prospect', intentTier: 'low' },
  { name: 'MI Road Royal Kundan', industry: 'Jewellery Wholesale', location: 'Jaipur', size: 'Small', employees: 43, revenue: '47000000.00', status: 'Prospect', intentTier: 'low' },
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Ishaan', 'Shaurya',
  'Ananya', 'Diya', 'Isha', 'Kavya', 'Meera', 'Nandini', 'Riya', 'Sanya',
  'Harsh', 'Kunal', 'Manish', 'Nikhil', 'Pranav', 'Rishi', 'Sagar', 'Tanmay',
  'Bhavna', 'Chitra', 'Devika', 'Gauri', 'Hema', 'Juhi', 'Komal', 'Lavanya',
];

const LAST_NAMES = [
  'Shah', 'Patel', 'Mehta', 'Jhaveri', 'Zaveri', 'Parekh', 'Desai', 'Gandhi',
  'Kothari', 'Sanghvi', 'Bafna', 'Rathore', 'Agarwal', 'Bansal', 'Jain', 'Soni',
  'Choksi', 'Vora', 'Doshi', 'Modi', 'Kulkarni', 'Nair', 'Iyer', 'Reddy',
];

const DESIGNATIONS = [
  'Managing Director',
  'Head of Procurement',
  'VP Retail Operations',
  'Chief Financial Officer',
  'IT & ERP Manager',
  'Director of Manufacturing',
  'Inventory & Hallmarking Lead',
  'Senior Partner',
  'Merchandising Head',
  'Operations Controller',
];

const EVENT_PAGE_MAP = {
  'Homepage Visit': '/',
  'Product Page Visit': '/product',
  'Pricing Page Visit': '/pricing',
  'Brochure Download': '/product#brochure',
  'Contact Form Submission': '/contact',
  'Repeated Visit': '/pricing',
};

function makeSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);
}

function getIstMonthWindow(now, monthsAgo) {
  const nowIst = new Date(now.getTime() + IST_OFFSET_MS);
  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth();
  const totalMonths = year * 12 + month - monthsAgo;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;

  const start = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0, 0) - IST_OFFSET_MS);
  const nextMonthStart = new Date(Date.UTC(targetYear, targetMonth + 1, 1, 0, 0, 0, 0) - IST_OFFSET_MS);
  const end = nextMonthStart > now ? new Date(now.getTime() - 60_000) : new Date(nextMonthStart.getTime() - 60_000);
  return { start, end };
}

function randomDateBetween(rng, start, end) {
  const s = start.getTime();
  const e = Math.max(s + 1000, end.getTime());
  return new Date(s + Math.floor(rng() * (e - s)));
}

async function readManifest() {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeManifest(manifest) {
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

async function deleteManifest() {
  await fs.rm(MANIFEST_PATH, { force: true });
}

async function rollbackCreatedIds(createdIds) {
  const summary = {};
  const deleteOps = [
    ['notifications', Notification],
    ['tasks', Task],
    ['leads', Lead],
    ['activities', Activity],
    ['campaignaccounts', CampaignAccount],
    ['campaigns', Campaign],
    ['contacts', Contact],
    ['companies', Company],
    ['users', User],
  ];

  for (const [key, Model] of deleteOps) {
    const ids = createdIds[key] || [];
    if (ids.length === 0) {
      summary[key] = 0;
      continue;
    }
    const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
    const filter = key === 'users' ? { _id: { $in: objectIds }, ...USER_RECORD_FILTER } : { _id: { $in: objectIds } };
    const res = await Model.deleteMany(filter);
    summary[key] = res.deletedCount || 0;
  }

  return summary;
}

export async function runSeedDemoData({ preview = false, rollback = false } = {}) {
  loadEnvironmentFile();
  const { env, demoPassword } = await assertSafeDatabaseEnvironment({
    rawEnv: process.env,
    allowAtlas: false,
  });

  await connectDatabase({
    uri: env.mongoUri,
    expectedDbName: env.expectedDbName,
  });

  const db = mongoose.connection.db;
  const replicaInfo = await verifyReplicaSetPrimary(db);

  if (rollback) {
    const manifest = await readManifest();
    if (!manifest) {
      await disconnectDatabase();
      return {
        mode: 'rollback',
        status: 'no_manifest',
        message: 'No local seed manifest found; nothing rolled back.',
      };
    }
    const deleted = await rollbackCreatedIds(manifest.createdIds || {});
    await deleteManifest();
    await disconnectDatabase();
    return {
      mode: 'rollback',
      status: 'completed',
      deleted,
    };
  }

  const baseline = await inspectDatabaseState(db, env.mongoUri);

  // Plan counts based on existing baseline
  const existingUserEmails = new Set(
    (await User.find(USER_RECORD_FILTER).select('email').lean()).map((u) => u.email),
  );
  const plannedNewUsers = ADDITIONAL_USERS.filter((u) => !existingUserEmails.has(u.email)).length;

  const existingCompanyNames = new Set(
    (await Company.find({}).select('name').lean()).map((c) => c.name),
  );
  const plannedNewCompanies = COMPANY_SEEDS.filter((c) => !existingCompanyNames.has(c.name)).length;

  const plannedAdds = {
    users: plannedNewUsers,
    companies: plannedNewCompanies,
    contacts: Math.max(0, 150 - baseline.counts.contacts),
    campaigns: Math.max(0, 12 - baseline.counts.campaigns),
    campaignaccounts: Math.max(0, 180 - baseline.counts.campaignaccounts),
    activities: Math.max(0, 1480 - baseline.counts.activities),
    leads: Math.max(0, 120 - baseline.counts.leads),
    tasks: Math.max(0, 100 - baseline.counts.tasks),
    notifications: Math.max(0, 240 - baseline.counts.notifications),
  };

  const storageEstimate = estimatePlannedStorage(plannedAdds);

  if (preview) {
    await disconnectDatabase();
    return {
      mode: 'preview',
      environment: {
        database: replicaInfo.databaseName,
        replicaSet: replicaInfo.setName,
        isWritablePrimary: replicaInfo.isWritablePrimary,
      },
      existing: baseline,
      plannedNewRecords: plannedAdds,
      plannedFinalTargets: {
        users: baseline.counts.users + plannedAdds.users,
        companies: baseline.counts.companies + plannedAdds.companies,
        contacts: baseline.counts.contacts + plannedAdds.contacts,
        leads: baseline.counts.leads + plannedAdds.leads,
        activities: baseline.counts.activities + plannedAdds.activities,
        campaigns: baseline.counts.campaigns + plannedAdds.campaigns,
        campaignaccounts: baseline.counts.campaignaccounts + plannedAdds.campaignaccounts,
        tasks: baseline.counts.tasks + plannedAdds.tasks,
        notifications: baseline.counts.notifications + plannedAdds.notifications,
      },
      storageEstimate,
      storageBudget: {
        targetRangeMB: `${formatMb(STORAGE_BUDGET.targetMinBytes)}-${formatMb(STORAGE_BUDGET.targetMaxBytes)}`,
        maxAdditionalMB: formatMb(STORAGE_BUDGET.maxAdditionalBytes),
        conservativeAtlasCeilingMB: formatMb(STORAGE_BUDGET.conservativeAtlasCeilingBytes),
        atlasNote: 'Local-only batch; cluster-wide Atlas usage not measured in this batch.',
      },
    };
  }

  // Ensure all model indexes exist before seeding
  await syncAllModelIndexes(ALL_MODELS);

  const rng = createRng(SEED_NUMBER);
  const now = new Date();
  const manifest = (await readManifest()) || {
    seedVersion: 1,
    createdAt: now.toISOString(),
    createdIds: {
      users: [],
      companies: [],
      contacts: [],
      campaigns: [],
      campaignaccounts: [],
      activities: [],
      leads: [],
      tasks: [],
      notifications: [],
    },
  };

  const runCreatedIds = {
    users: [],
    companies: [],
    contacts: [],
    campaigns: [],
    campaignaccounts: [],
    activities: [],
    leads: [],
    tasks: [],
    notifications: [],
  };

  const batchStorageLog = [];
  const trackBatch = async (batchName) => {
    const current = await inspectDatabaseState(db, env.mongoUri);
    const delta = assertStorageBudget({ baseline, current, uri: env.mongoUri });
    batchStorageLog.push({
      batch: batchName,
      dataSizeBytes: current.dataSize,
      indexSizeBytes: current.indexSize,
      additionalTotalBytes: delta.additionalTotalBytes,
    });
    return delta;
  };

  const recordCreated = (col, id) => {
    const idStr = id.toString();
    runCreatedIds[col].push(idStr);
    if (!manifest.createdIds[col].includes(idStr)) {
      manifest.createdIds[col].push(idStr);
    }
  };

  try {
    // ------------------------------------------------------------------
    // BATCH 1: USERS (Preserve existing 4 demo users, add 10 more = 14)
    // ------------------------------------------------------------------
    const demoAdmin = await User.findOne({ ...USER_RECORD_FILTER, email: 'admin@marketpulse.example' }).lean();
    const demoSalesMgr = await User.findOne({ ...USER_RECORD_FILTER, email: 'manager@marketpulse.example' }).lean();
    const demoMktMgr = await User.findOne({ ...USER_RECORD_FILTER, email: 'marketing@marketpulse.example' }).lean();
    const demoSalesRep = await User.findOne({ ...USER_RECORD_FILTER, email: 'sales@marketpulse.example' }).lean();

    if (!demoAdmin || !demoSalesMgr || !demoMktMgr || !demoSalesRep) {
      throw new Error('Existing 4 demo login accounts must be present. Run npm run seed:demo first.');
    }

    const userByKey = new Map([
      ['admin', demoAdmin],
      ['salesManager', demoSalesMgr],
      ['marketingManager', demoMktMgr],
      ['salesRep', demoSalesRep],
    ]);

    let sharedPasswordHash = null;
    for (const spec of ADDITIONAL_USERS) {
      const existing = await User.findOne({ ...USER_RECORD_FILTER, email: spec.email }).lean();
      if (existing) {
        userByKey.set(spec.key, existing);
        continue;
      }
      if (!sharedPasswordHash) {
        sharedPasswordHash = await hashPassword(demoPassword, DEFAULT_BCRYPT_SALT_ROUNDS);
      }
      const managerId = spec.managerKey ? userByKey.get(spec.managerKey)?._id ?? null : null;
      const created = await User.create({
        recordType: 'user',
        name: spec.name,
        email: spec.email,
        passwordHash: sharedPasswordHash,
        role: spec.role,
        phone: spec.phone,
        managerId,
        isActive: true,
        sessions: [],
      });
      userByKey.set(spec.key, created.toObject());
      recordCreated('users', created._id);
    }

    const allReps = [
      userByKey.get('salesRep'),
      userByKey.get('rep1_2'),
      userByKey.get('rep1_3'),
      userByKey.get('rep1_4'),
      userByKey.get('rep2_1'),
      userByKey.get('rep2_2'),
      userByKey.get('rep2_3'),
      userByKey.get('rep2_4'),
    ];
    const allManagers = [userByKey.get('salesManager'), userByKey.get('mgr2')];
    const allMktMgrs = [
      userByKey.get('marketingManager'),
      userByKey.get('mkt2'),
      userByKey.get('mkt3'),
    ];

    await trackBatch('users');

    // ------------------------------------------------------------------
    // BATCH 2: COMPANIES (47 new + 3 existing = 50) & CONTACTS (147 + 3 = 150)
    // ------------------------------------------------------------------
    const companyTierMap = new Map();
    const allCompanies = await Company.find({}).lean();
    for (const c of allCompanies) {
      if (c.demoPublicKey === 'aurum-jewels-demo') companyTierMap.set(c._id.toString(), 'existing_high');
      else companyTierMap.set(c._id.toString(), 'existing_low');
    }

    // Rep assignment plan across 47 new companies:
    // Give Demo Sales Rep 8 companies, 7 other reps 4-5 each (~32), and 7 unassigned.
    const assignmentSlots = [];
    for (let i = 0; i < 8; i += 1) assignmentSlots.push(demoSalesRep._id);
    for (let r = 1; r < allReps.length; r += 1) {
      const countForRep = r <= 4 ? 5 : 4; // 4*5 + 3*4 = 32
      for (let k = 0; k < countForRep; k += 1) assignmentSlots.push(allReps[r]._id);
    }
    while (assignmentSlots.length < COMPANY_SEEDS.length) {
      assignmentSlots.push(null); // 7 unassigned companies for Sales Manager scope
    }

    for (let idx = 0; idx < COMPANY_SEEDS.length; idx += 1) {
      const seed = COMPANY_SEEDS[idx];
      let comp = await Company.findOne({ name: seed.name }).lean();
      if (!comp) {
        const slug = makeSlug(seed.name);
        const created = await Company.create({
          name: seed.name,
          website: seed.isDemoCompany
            ? `https://${seed.demoPublicKey}.jewelerp.example`
            : `https://www.${slug}.example`,
          industry: seed.industry,
          location: seed.location,
          employeeCount: seed.employees,
          annualRevenue: toDecimal128(seed.revenue, 'annualRevenue'),
          size: seed.size,
          status: seed.status,
          isDemoCompany: Boolean(seed.isDemoCompany),
          demoPublicKey: seed.isDemoCompany ? seed.demoPublicKey : undefined,
          assignedTo: assignmentSlots[idx] ?? null,
          createdBy: demoAdmin._id,
          isArchived: false,
        });
        comp = created.toObject();
        recordCreated('companies', comp._id);
        allCompanies.push(comp);
      }
      companyTierMap.set(comp._id.toString(), seed.intentTier);
    }

    // Contacts: bring total to 150 (3 per company average)
    let currentContactsCount = await Contact.countDocuments({});
    const contactsByCompany = new Map();
    for (const c of await Contact.find({}).lean()) {
      const cid = c.companyId.toString();
      if (!contactsByCompany.has(cid)) contactsByCompany.set(cid, []);
      contactsByCompany.get(cid).push(c);
    }

    let contactSeq = 1;
    for (const comp of allCompanies) {
      const cid = comp._id.toString();
      const existingForComp = contactsByCompany.get(cid) || [];
      const targetForComp = comp.isDemoCompany ? 2 : 3;
      const slug = makeSlug(comp.name);

      for (let j = existingForComp.length; j < targetForComp && currentContactsCount < 150; j += 1) {
        const firstName = FIRST_NAMES[(contactSeq * 3 + j) % FIRST_NAMES.length];
        const lastName = LAST_NAMES[(contactSeq * 5 + j) % LAST_NAMES.length];
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${contactSeq}@${slug}.example`;
        contactSeq += 1;

        const exists = await Contact.exists({ companyId: comp._id, email });
        if (exists) continue;

        const created = await Contact.create({
          firstName,
          lastName,
          email,
          phone: `+91 98${String(10000000 + contactSeq * 137).slice(0, 8)}`,
          designation: DESIGNATIONS[(contactSeq + j) % DESIGNATIONS.length],
          companyId: comp._id,
          createdBy: comp.assignedTo || demoAdmin._id,
        });
        const obj = created.toObject();
        if (!contactsByCompany.has(cid)) contactsByCompany.set(cid, []);
        contactsByCompany.get(cid).push(obj);
        recordCreated('contacts', created._id);
        currentContactsCount += 1;
      }
    }

    await trackBatch('companies_and_contacts');

    // ------------------------------------------------------------------
    // BATCH 3: CAMPAIGNS (11 new + 1 existing = 12) & CAMPAIGN ACCOUNTS (~180)
    // ------------------------------------------------------------------
    const CAMPAIGN_SPECS = [
      // 3 Draft
      {
        name: 'Q1 Bullion Compliance Suite Outreach',
        description: 'Targeted outreach for bullion traders preparing for automated hallmarking and GST ledger reconciliation.',
        targetIndustry: 'Bullion Trading',
        targetLocation: 'All',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 40,
        startOffsetDays: 5,
        endOffsetDays: 45,
        status: 'Draft',
        targetMetric: 'converted_leads',
        targetGoal: 3,
        creatorKey: 'marketingManager',
        profile: 'no_conversions',
      },
      {
        name: 'Jaipur Kundan Artisanal ERP Launch',
        description: 'Introducing karigar weight-loss tracking and custom order workflows to Jaipur heritage jewellers.',
        targetIndustry: 'Jewellery Wholesale',
        targetLocation: 'Jaipur',
        targetCompanySizes: ['Small', 'Medium'],
        minIntentScore: 30,
        startOffsetDays: 10,
        endOffsetDays: 60,
        status: 'Draft',
        targetMetric: 'enquiries',
        targetGoal: 5,
        creatorKey: 'mkt2',
        profile: 'no_conversions',
      },
      {
        name: 'Diamond Cutters Cloud Inventory Preview',
        description: 'Pre-launch campaign for Surat and Mumbai diamond processors evaluating lot-level parcel tracking.',
        targetIndustry: 'Diamond Processing',
        targetLocation: 'All',
        targetCompanySizes: ['Large'],
        minIntentScore: 60,
        startOffsetDays: 15,
        endOffsetDays: 75,
        status: 'Draft',
        targetMetric: 'converted_leads',
        targetGoal: 2,
        creatorKey: 'mkt3',
        profile: 'no_conversions',
      },
      // 4 new Active (+ 1 existing = 5 Active)
      {
        name: 'High-Intent Jewellery ERP Acceleration',
        description: 'Active ABM campaign targeting high-intent jewellery manufacturers and retailers across India.',
        targetIndustry: 'All',
        targetLocation: 'All',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 60,
        startOffsetDays: -35,
        endOffsetDays: 25,
        status: 'Active',
        targetMetric: 'converted_leads',
        targetGoal: 2,
        creatorKey: 'marketingManager',
        profile: 'target_reached',
      },
      {
        name: 'Surat & Rajkot Manufacturing Modernization',
        description: 'Active outreach for casting, filigree, and multi-branch manufacturing units in Gujarat.',
        targetIndustry: 'Jewellery Manufacturing',
        targetLocation: 'All',
        targetCompanySizes: ['Small', 'Medium', 'Large'],
        minIntentScore: 40,
        startOffsetDays: -25,
        endOffsetDays: 35,
        status: 'Active',
        targetMetric: 'enquiries',
        targetGoal: 8,
        creatorKey: 'marketingManager',
        profile: 'partial_progress',
      },
      {
        name: 'Western India Retail POS & Billing Drive',
        description: 'Multi-store retail POS and RFID stock audit campaign across Mumbai, Ahmedabad, and Pune.',
        targetIndustry: 'Jewellery Retail',
        targetLocation: 'All',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 40,
        startOffsetDays: -20,
        endOffsetDays: 40,
        status: 'Active',
        targetMetric: 'converted_leads',
        targetGoal: 3,
        creatorKey: 'mkt2',
        profile: 'partial_progress',
      },
      {
        name: 'Festive Wholesale Replenishment Campaign',
        description: 'Active engagement for wholesale distributors seeking real-time gold rate locking.',
        targetIndustry: 'Jewellery Wholesale',
        targetLocation: 'All',
        targetCompanySizes: ['Small', 'Medium'],
        minIntentScore: 20,
        startOffsetDays: -12,
        endOffsetDays: 48,
        status: 'Active',
        targetMetric: 'enquiries',
        targetGoal: 4,
        creatorKey: 'mkt3',
        profile: 'no_conversions',
      },
      // 4 Completed (historical within last 6 months)
      {
        name: 'Diwali Peak Readiness ERP Campaign',
        description: 'Completed pre-festive campaign driving retail and wholesale ERP onboarding across major hubs.',
        targetIndustry: 'All',
        targetLocation: 'All',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 40,
        startOffsetDays: -120,
        endOffsetDays: -60,
        status: 'Completed',
        targetMetric: 'converted_leads',
        targetGoal: 2,
        creatorKey: 'marketingManager',
        profile: 'completed_reached',
      },
      {
        name: 'Gujarat Diamond & Bullion Summit Follow-Up',
        description: 'Post-expo nurture campaign for Surat and Ahmedabad accounts.',
        targetIndustry: 'Diamond Processing',
        targetLocation: 'Surat',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 40,
        startOffsetDays: -150,
        endOffsetDays: -95,
        status: 'Completed',
        targetMetric: 'converted_leads',
        targetGoal: 2,
        creatorKey: 'mkt2',
        profile: 'completed_reached',
      },
      {
        name: 'Hallmarking HUID Compliance Workshop',
        description: 'Educational webinar and demo campaign for hallmarking compliance.',
        targetIndustry: 'Jewellery Manufacturing',
        targetLocation: 'All',
        targetCompanySizes: ['Small', 'Medium'],
        minIntentScore: 20,
        startOffsetDays: -170,
        endOffsetDays: -125,
        status: 'Completed',
        targetMetric: 'enquiries',
        targetGoal: 3,
        creatorKey: 'marketingManager',
        profile: 'completed_partial',
      },
      {
        name: 'Southern Retail Expansion Drive',
        description: 'Historical campaign focused on Chennai, Hyderabad, and Thrissur jewellery chains.',
        targetIndustry: 'Jewellery Retail',
        targetLocation: 'All',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 30,
        startOffsetDays: -90,
        endOffsetDays: -40,
        status: 'Completed',
        targetMetric: 'converted_leads',
        targetGoal: 2,
        creatorKey: 'mkt3',
        profile: 'completed_reached',
      },
    ];

    const allCampaigns = await Campaign.find({}).lean();
    const campaignProfileMap = new Map();

    for (const spec of CAMPAIGN_SPECS) {
      let camp = await Campaign.findOne({ name: spec.name }).lean();
      if (!camp) {
        const startDate = new Date(now.getTime() + spec.startOffsetDays * 86_400_000);
        const endDate = new Date(now.getTime() + spec.endOffsetDays * 86_400_000);
        const creator = userByKey.get(spec.creatorKey) || demoMktMgr;
        const created = await Campaign.create({
          name: spec.name,
          description: spec.description,
          targetIndustry: spec.targetIndustry,
          targetLocation: spec.targetLocation,
          targetCompanySizes: spec.targetCompanySizes,
          minIntentScore: spec.minIntentScore,
          startDate,
          endDate,
          status: spec.status,
          targetMetric: spec.targetMetric,
          targetGoal: spec.targetGoal,
          targetReachedAt: null,
          isArchived: false,
          createdBy: creator._id,
        });
        camp = created.toObject();
        recordCreated('campaigns', camp._id);
        allCampaigns.push(camp);
      }
      campaignProfileMap.set(camp._id.toString(), spec.profile);
    }

    await trackBatch('campaigns');

    // ------------------------------------------------------------------
    // BATCH 4: ACTIVITIES (~1480 total) & INTENT SCORING
    // ------------------------------------------------------------------
    // Build deterministic activity payloads per company tier so scores strictly
    // match ~15 High Intent, ~20 Medium Intent, ~15 Low Intent.
    let existingActivitiesCount = await Activity.countDocuments(ACTIVITY_RECORD_FILTER);
    const desiredTotalActivities = 1480;
    const activitiesToCreateCount =
      manifest.createdIds.activities.length === 0
        ? Math.max(0, desiredTotalActivities - existingActivitiesCount)
        : 0;

    if (activitiesToCreateCount > 0) {
      const highCompanies = allCompanies.filter((c) => companyTierMap.get(c._id.toString()) === 'high');
      const medCompanies = allCompanies.filter((c) => companyTierMap.get(c._id.toString()) === 'medium');
      const lowCompanies = allCompanies.filter((c) => companyTierMap.get(c._id.toString()) === 'low');

      const plannedActivities = [];
      const visitorBindingsToCreate = [];

      const activeAndCompletedCampaigns = allCampaigns.filter((c) => c.status !== 'Draft' && !c.isArchived);

      const addCompanyActivities = (company, eventList, { baseCampaign = null } = {}) => {
        const visitorId = deterministicUuidV4(rng);
        let sessionId = `sess-${deterministicUuidV4(rng).slice(0, 18)}`;
        visitorBindingsToCreate.push({
          recordType: 'visitor_binding',
          visitorId,
          companyId: company._id,
        });

        let cursorTime = getIstMonthWindow(now, randInt(rng, 0, 5)).start;
        for (let i = 0; i < eventList.length; i += 1) {
          const eventType = eventList[i];
          if (eventType === 'Repeated Visit') {
            sessionId = `sess-${deterministicUuidV4(rng).slice(0, 18)}`;
            cursorTime = new Date(cursorTime.getTime() + 45 * 60_000);
          } else {
            cursorTime = new Date(cursorTime.getTime() + randInt(rng, 2, 18) * 60_000);
          }
          if (cursorTime > now) {
            cursorTime = new Date(now.getTime() - randInt(rng, 60_000, 3_600_000));
          }

          let campaignId = null;
          let ts = cursorTime;
          if (baseCampaign && i === eventList.length - 1 && eventType === 'Contact Form Submission') {
            campaignId = baseCampaign._id;
            const winEnd = baseCampaign.endDate > now ? new Date(now.getTime() - 60_000) : baseCampaign.endDate;
            ts = randomDateBetween(rng, baseCampaign.startDate, winEnd);
          }

          const contacts = contactsByCompany.get(company._id.toString()) || [];
          const primaryContact = contacts[0];
          const metadata = {
            simulatedCompanyLabel: company.name,
            referrer: 'https://jewelerp.example',
          };
          if (eventType === 'Brochure Download') {
            metadata.brochureName = 'jewellery-erp-brochure.pdf';
          }
          if (eventType === 'Contact Form Submission') {
            metadata.enquiryName = primaryContact ? `${primaryContact.firstName} ${primaryContact.lastName}` : 'Demo Contact';
            metadata.enquiryEmail = primaryContact ? primaryContact.email : `enquiry@${makeSlug(company.name)}.example`;
            metadata.enquiryPhone = primaryContact ? primaryContact.phone : '+91 98200 00001';
            metadata.enquiryMessage = `Requesting Jewellery ERP pricing and implementation timeline for ${company.name}.`;
          }
          if (campaignId) {
            metadata.campaignAttributionVerified = true;
            metadata.requestedCampaignId = campaignId.toString();
          }

          plannedActivities.push({
            recordType: 'activity',
            eventId: deterministicUuidV4(rng),
            companyId: company._id,
            visitorId,
            sessionId,
            eventType,
            visitedPage: EVENT_PAGE_MAP[eventType],
            timestamp: ts,
            campaignId,
            identitySource: company.isDemoCompany ? 'simulated_demo_selector' : 'demo_association_form',
            isSimulatedIdentity: true,
            metadata,
            processingStatus: 'completed',
            scoredPoints: INTENT_EVENT_WEIGHTS[eventType],
            processedAt: ts,
            processingAttempts: 1,
            lastProcessingError: '',
          });
        }
      };

      // Low Intent (0–39 pts): 2-3 events per company
      const lowPatterns = [
        ['Homepage Visit', 'Product Page Visit'], // 15
        ['Homepage Visit', 'Product Page Visit', 'Repeated Visit'], // 25
        ['Homepage Visit', 'Pricing Page Visit'], // 25
        ['Product Page Visit', 'Brochure Download'], // 25
        ['Homepage Visit', 'Product Page Visit', 'Brochure Download'], // 30
        ['Homepage Visit', 'Repeated Visit', 'Brochure Download'], // 30
      ];
      for (let i = 0; i < lowCompanies.length; i += 1) {
        addCompanyActivities(lowCompanies[i], lowPatterns[i % lowPatterns.length]);
      }

      // Medium Intent (40–69 pts): 4-6 events per company
      const medPatterns = [
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Repeated Visit'], // 45
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download'], // 50
        ['Homepage Visit', 'Product Page Visit', 'Brochure Download', 'Contact Form Submission'], // 60
        ['Homepage Visit', 'Product Page Visit', 'Repeated Visit', 'Pricing Page Visit', 'Brochure Download'], // 60
        ['Homepage Visit', 'Pricing Page Visit', 'Brochure Download', 'Repeated Visit'], // 50
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Repeated Visit', 'Product Page Visit'], // 55
      ];
      for (let i = 0; i < medCompanies.length; i += 1) {
        const camp = activeAndCompletedCampaigns[i % activeAndCompletedCampaigns.length];
        addCompanyActivities(medCompanies[i], medPatterns[i % medPatterns.length], { baseCampaign: camp });
      }

      // 40 Unlinked anonymous activities
      for (let i = 0; i < 40; i += 1) {
        const eventType = pick(rng, ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download']);
        const ts = getIstMonthWindow(now, randInt(rng, 0, 5)).start;
        plannedActivities.push({
          recordType: 'activity',
          eventId: deterministicUuidV4(rng),
          companyId: null,
          visitorId: deterministicUuidV4(rng),
          sessionId: `anon-${deterministicUuidV4(rng).slice(0, 18)}`,
          eventType,
          visitedPage: EVENT_PAGE_MAP[eventType],
          timestamp: new Date(ts.getTime() + randInt(rng, 1, 20) * 3_600_000),
          campaignId: null,
          identitySource: 'unlinked_anonymous',
          isSimulatedIdentity: false,
          metadata: { referrer: 'https://jewelerp.example' },
          processingStatus: 'unlinked',
          scoredPoints: 0,
          processedAt: null,
          processingAttempts: 0,
          lastProcessingError: '',
        });
      }

      // High Intent (70–100 pts): varied target distribution across the 14 seed high-intent accounts
      // (combined with 1 pre-existing 100-pt demo account => 100, 100, 95, 95, 90, 90, 85, 85, 80, 80, 75, 75, 70, 70, 70).
      const highIntentPatterns = [
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Pricing Page Visit'], // 100
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Brochure Download'], // 95
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Brochure Download'], // 95
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit'], // 90
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit'], // 90
        ['Homepage Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Brochure Download'], // 85
        ['Homepage Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Brochure Download'], // 85
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission'], // 80
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission'], // 80
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Contact Form Submission', 'Repeated Visit'], // 75
        ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Contact Form Submission', 'Repeated Visit'], // 75
        ['Homepage Visit', 'Product Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit'], // 70
        ['Homepage Visit', 'Product Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit'], // 70
        ['Homepage Visit', 'Product Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit'], // 70
      ];

      for (let i = 0; i < highCompanies.length; i += 1) {
        const pattern = highIntentPatterns[i % highIntentPatterns.length];
        addCompanyActivities(highCompanies[i], pattern, {
          baseCampaign: activeAndCompletedCampaigns[i % activeAndCompletedCampaigns.length],
        });
      }

      // Insert visitor bindings cleanly (upsert to avoid E11000 on partial index)
      for (const vb of visitorBindingsToCreate) {
        const res = await Activity.findOneAndUpdate(
          { recordType: 'visitor_binding', visitorId: vb.visitorId },
          { $setOnInsert: vb },
          { upsert: true, returnDocument: 'after', includeResultMetadata: true },
        );
        if (res?.lastErrorObject?.upserted && res?.value?._id) {
          recordCreated('activities', res.value._id);
        }
      }

      // Insert activities in bounded chunks of 250
      for (let offset = 0; offset < plannedActivities.length; offset += 250) {
        const chunk = plannedActivities.slice(offset, offset + 250);
        const inserted = await Activity.insertMany(chunk, { ordered: false });
        for (const doc of inserted) {
          recordCreated('activities', doc._id);
        }
      }
    }

    // Recompute intentScore, intentLevel, intentBreakdown for every company strictly from completed activities
    const companyMapById = new Map();
    for (const comp of allCompanies) {
      const completed = await Activity.find({
        ...ACTIVITY_RECORD_FILTER,
        companyId: comp._id,
        processingStatus: 'completed',
      })
        .select('eventType timestamp')
        .lean();

      const prevScore = comp.intentScore ?? 0;
      const computed = computeIntentBreakdown(completed, now);
      await Company.updateOne(
        { _id: comp._id },
        {
          $set: {
            intentScore: computed.intentScore,
            intentLevel: computed.intentLevel,
            intentBreakdown: computed.intentBreakdown,
          },
        },
      );
      comp.intentScore = computed.intentScore;
      comp.intentLevel = computed.intentLevel;
      companyMapById.set(comp._id.toString(), comp);

      // Persist HIGH_INTENT_COMPANY notifications when crossing >= 70
      if (prevScore < 70 && computed.intentScore >= 70) {
        const session = await mongoose.startSession();
        let createdAlerts = [];
        try {
          await session.withTransaction(async () => {
            createdAlerts = await persistHighIntentNotificationsInTx({
              company: comp,
              prevScore,
              nextScore: computed.intentScore,
              nextLevel: computed.intentLevel,
              session,
            });
          });
        } finally {
          await session.endSession();
        }
        for (const alert of createdAlerts) {
          recordCreated('notifications', alert._id);
        }
      }
    }

    await trackBatch('activities_and_intent_scoring');

    // ------------------------------------------------------------------
    // BATCH 5: CAMPAIGN ACCOUNTS (~180 total)
    // ------------------------------------------------------------------
    let currentCaCount = await CampaignAccount.countDocuments({});
    const campaignAccountsByCampaign = new Map();
    for (const ca of await CampaignAccount.find({}).lean()) {
      const cid = ca.campaignId.toString();
      if (!campaignAccountsByCampaign.has(cid)) campaignAccountsByCampaign.set(cid, []);
      campaignAccountsByCampaign.get(cid).push(ca.companyId);
    }

    for (const camp of allCampaigns) {
      const campIdStr = camp._id.toString();
      if (!campaignAccountsByCampaign.has(campIdStr)) campaignAccountsByCampaign.set(campIdStr, []);
      const existingList = campaignAccountsByCampaign.get(campIdStr);
      const existingSet = new Set(existingList.map((id) => id.toString()));

      // Find matching companies per campaign criteria
      const matching = allCompanies.filter((comp) => {
        if (comp.isArchived) return false;
        if ((comp.intentScore ?? 0) < (camp.minIntentScore ?? 0)) return false;
        if (camp.targetIndustry && camp.targetIndustry !== 'All' && comp.industry !== camp.targetIndustry) return false;
        if (camp.targetLocation && camp.targetLocation !== 'All' && !comp.location.includes(camp.targetLocation)) return false;
        if (Array.isArray(camp.targetCompanySizes) && camp.targetCompanySizes.length > 0 && !camp.targetCompanySizes.includes(comp.size)) return false;
        return true;
      });

      // Fallback pool if strict criteria match fewer than 12
      const candidates = matching.length >= 10
        ? matching
        : [...matching, ...allCompanies.filter((c) => !c.isArchived && !matching.includes(c))];

      const targetPerCampaign = 15;
      for (const comp of candidates) {
        if (existingList.length >= targetPerCampaign && currentCaCount >= 180) break;
        if (existingList.length >= targetPerCampaign) break;
        if (existingSet.has(comp._id.toString())) continue;

        const ca = await CampaignAccount.create({
          campaignId: camp._id,
          companyId: comp._id,
          addedBy: camp.createdBy || demoMktMgr._id,
          matchedAt: camp.startDate < now ? camp.startDate : now,
          intentScoreAtSelection: comp.intentScore ?? 0,
        });
        existingSet.add(comp._id.toString());
        existingList.push(comp._id);
        recordCreated('campaignaccounts', ca._id);
        currentCaCount += 1;
      }

      // Align attributed Contact Form Submission activities so campaignId is valid for CampaignAccounts
      await Activity.updateMany(
        {
          ...ACTIVITY_RECORD_FILTER,
          campaignId: camp._id,
          companyId: { $nin: existingList },
        },
        { $set: { campaignId: null } },
      );
    }

    await trackBatch('campaign_accounts');

    // ------------------------------------------------------------------
    // BATCH 6: LEADS (120 total across 7 stages & 6 IST months)
    // ------------------------------------------------------------------
    const existingLeadsCount = await Lead.countDocuments({});
    const leadsToCreate = Math.max(0, 120 - existingLeadsCount);

    const createdLeads = [];
    if (leadsToCreate > 0) {
      const stageQuotas = [
        { status: 'New', count: 24 },
        { status: 'Contacted', count: 20 },
        { status: 'Qualified', count: 22 },
        { status: 'Proposal', count: 18 },
        { status: 'Negotiation', count: 12 },
        { status: 'Converted', count: 18 },
        { status: 'Lost', count: 6 },
      ];

      // Varied monthly distribution across last 6 IST months (index 5 = oldest, 0 = current)
      const monthDistribution = [14, 18, 22, 19, 25, 22]; // sums to 120
      const monthPool = [];
      for (let m = 0; m < 6; m += 1) {
        for (let k = 0; k < monthDistribution[m]; k += 1) monthPool.push(5 - m);
      }

      const stageList = [];
      for (const q of stageQuotas) {
        for (let k = 0; k < q.count; k += 1) stageList.push(q.status);
      }

      const enquiryPool = await Activity.find({
        ...ACTIVITY_RECORD_FILTER,
        eventType: 'Contact Form Submission',
        companyId: { $ne: null },
        'metadata.convertedLeadId': null,
      })
        .limit(15)
        .lean();

      // Prepare campaign attribution targets for realistic campaign metrics
      const activeCampaigns = allCampaigns.filter((c) => c.status === 'Active' && !c.isArchived);
      const completedCampaigns = allCampaigns.filter((c) => c.status === 'Completed' && !c.isArchived);
      const campaignTargetQueue = [];
      for (const camp of [...activeCampaigns, ...completedCampaigns]) {
        const prof = campaignProfileMap.get(camp._id.toString());
        if (prof === 'target_reached' || prof === 'completed_reached') {
          campaignTargetQueue.push({ camp, wantConverted: 3, wantOpen: 2 });
        } else if (prof === 'partial_progress' || prof === 'completed_partial') {
          campaignTargetQueue.push({ camp, wantConverted: 1, wantOpen: 3 });
        }
      }

      const leadTitles = [
        'Multi-Branch Jewellery ERP Rollout',
        'RFID Gold Inventory & Billing Suite',
        'Karigar Job-Work & Loss Tracking',
        'Bullion Ledger & HUID Compliance ERP',
        'Diamond Parcel & Assortment Management',
        'Omnichannel Bridal Showroom POS',
        'Wholesale Rate-Lock & Order Portal',
        'Centralized Hallmarking & Casting ERP',
      ];

      let enquiryIdx = 0;
      for (let i = 0; i < leadsToCreate; i += 1) {
        const status = stageList[i % stageList.length];
        const monthsAgo = monthPool[i % monthPool.length];
        const win = getIstMonthWindow(now, monthsAgo);

        let company = allCompanies[i % allCompanies.length];
        let campaignId = null;
        let createdAt = randomDateBetween(rng, win.start, win.end);

        // Bind eligible leads to campaigns so campaign metrics are rich and accurate
        if (status === 'Converted') {
          const targetEntry = campaignTargetQueue.find((e) => e.wantConverted > 0);
          if (targetEntry) {
            const targetedIds = campaignAccountsByCampaign.get(targetEntry.camp._id.toString()) || [];
            if (targetedIds.length > 0) {
              const chosenId = targetedIds[i % targetedIds.length].toString();
              company = companyMapById.get(chosenId) || company;
              campaignId = targetEntry.camp._id;
              const campEnd = targetEntry.camp.endDate > now ? new Date(now.getTime() - 3600_000) : targetEntry.camp.endDate;
              createdAt = randomDateBetween(rng, targetEntry.camp.startDate, campEnd);
              targetEntry.wantConverted -= 1;
            }
          }
        } else if (status !== 'Lost') {
          const targetEntry = campaignTargetQueue.find((e) => e.wantOpen > 0);
          if (targetEntry) {
            const targetedIds = campaignAccountsByCampaign.get(targetEntry.camp._id.toString()) || [];
            if (targetedIds.length > 0) {
              const chosenId = targetedIds[i % targetedIds.length].toString();
              company = companyMapById.get(chosenId) || company;
              campaignId = targetEntry.camp._id;
              const campEnd = targetEntry.camp.endDate > now ? new Date(now.getTime() - 3600_000) : targetEntry.camp.endDate;
              createdAt = randomDateBetween(rng, targetEntry.camp.startDate, campEnd);
              targetEntry.wantOpen -= 1;
            }
          }
        }

        const companyContacts = contactsByCompany.get(company._id.toString()) || [];
        const contact = companyContacts[i % companyContacts.length];
        const assigneeId = company.assignedTo || allReps[i % allReps.length]._id;

        let convertedAt = null;
        let closedAt = null;
        if (status === 'Converted') {
          const maxConv = campaignId
            ? (allCampaigns.find((c) => c._id.equals(campaignId))?.endDate || now)
            : now;
          const clampedMax = maxConv > now ? now : maxConv;
          convertedAt = randomDateBetween(rng, createdAt, clampedMax);
          closedAt = convertedAt;
        } else if (status === 'Lost') {
          closedAt = randomDateBetween(rng, createdAt, now);
        }

        let sourceActivityId = undefined;
        if (!campaignId && enquiryIdx < enquiryPool.length) {
          const candidateEnq = enquiryPool[enquiryIdx];
          if (candidateEnq.companyId.toString() === company._id.toString()) {
            sourceActivityId = candidateEnq._id;
            enquiryIdx += 1;
          }
        }

        const estLakhs = randInt(rng, 4, 85);
        const estimatedValue = toDecimal128(`${estLakhs * 100000}.00`, 'estimatedValue');

        const nextFollowUpAt =
          status === 'Converted' || status === 'Lost'
            ? null
            : i % 5 === 0
              ? new Date(now.getTime() + randInt(rng, 2, 18) * 3_600_000)
              : new Date(now.getTime() + randInt(rng, 2, 14) * 86_400_000);

        const notes = [
          {
            text: `Initial discovery completed with ${contact.firstName} ${contact.lastName} (${contact.designation}).`,
            createdBy: assigneeId,
            createdAt,
          },
        ];
        if (status !== 'New') {
          notes.push({
            text: `Stage progressed to ${status}; pricing & module scope reviewed for ${company.location} operations.`,
            createdBy: assigneeId,
            createdAt: closedAt || new Date(Math.min(now.getTime(), createdAt.getTime() + 86_400_000)),
          });
        }

        const leadDoc = await Lead.create({
          title: `${leadTitles[i % leadTitles.length]} — ${company.name.replace(' (Demo)', '')}`.slice(0, 145),
          companyId: company._id,
          contactId: contact._id,
          assignedTo: assigneeId,
          status,
          estimatedValue,
          campaignId,
          sourceActivityId,
          notes,
          nextFollowUpAt,
          convertedAt,
          closedAt,
          createdBy: assigneeId,
          createdAt,
          updatedAt: closedAt || createdAt,
        });

        if (sourceActivityId) {
          await Activity.updateOne(
            { _id: sourceActivityId },
            { $set: { 'metadata.convertedLeadId': leadDoc._id } },
          );
        }

        createdLeads.push(leadDoc.toObject());
        recordCreated('leads', leadDoc._id);
      }
    }

    await trackBatch('leads');

    // Evaluate campaign targets on Active campaigns so targetReachedAt + CAMPAIGN_TARGET_REACHED notifications reflect real DB metrics
    for (const camp of allCampaigns.filter((c) => !c.isArchived)) {
      const targetedIds = campaignAccountsByCampaign.get(camp._id.toString()) || [];
      if (targetedIds.length === 0) continue;
      const metrics = await computeCampaignMetrics(camp, targetedIds);
      const currentValue = camp.targetMetric === 'enquiries' ? metrics.enquiries : metrics.convertedLeads;
      if (camp.status === 'Active' && !camp.targetReachedAt && currentValue >= camp.targetGoal) {
        const updatedCamp = await Campaign.findOneAndUpdate(
          { _id: camp._id, status: 'Active', targetReachedAt: null },
          { $set: { targetReachedAt: now } },
          { returnDocument: 'after' },
        ).lean();
        if (updatedCamp) {
          const admins = await User.find({
            ...USER_RECORD_FILTER,
            role: 'Admin',
            isActive: true,
          })
            .select('_id')
            .lean();
          const recipientSet = new Set(admins.map((a) => a._id.toString()));
          if (updatedCamp.createdBy) recipientSet.add(updatedCamp.createdBy.toString());

          for (const recipientId of recipientSet) {
            const dedupeKey = `campaign_target:${updatedCamp._id}:${recipientId}`;
            const res = await Notification.findOneAndUpdate(
              { dedupeKey },
              {
                $setOnInsert: {
                  recipientId,
                  type: 'CAMPAIGN_TARGET_REACHED',
                  title: 'Campaign Target Reached',
                  message: `Campaign "${updatedCamp.name}" reached its ${updatedCamp.targetMetric} goal (${currentValue}/${updatedCamp.targetGoal}).`,
                  entityType: 'Campaign',
                  entityId: updatedCamp._id,
                  dedupeKey,
                  isRead: false,
                  readAt: null,
                },
              },
              { upsert: true, returnDocument: 'after', includeResultMetadata: true },
            );
            if (res?.lastErrorObject?.upserted && res?.value?._id) {
              recordCreated('notifications', res.value._id);
            }
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // BATCH 7: TASKS (100 total: 30 Pending, 25 In Progress, 35 Completed, 10 Overdue)
    // ------------------------------------------------------------------
    const existingTasksCount = await Task.countDocuments({});
    const tasksToCreate = Math.max(0, 100 - existingTasksCount);
    if (tasksToCreate > 0) {
      const taskSpecs = [
        ...Array(30).fill({ status: 'Pending', overdue: false }),
        ...Array(25).fill({ status: 'In Progress', overdue: false }),
        ...Array(35).fill({ status: 'Completed', overdue: false }),
        ...Array(10).fill({ status: 'Pending', overdue: true }),
      ];

      const allLeads = await Lead.find({}).lean();
      const taskTitles = [
        'Prepare customized Jewellery ERP ROI deck',
        'Schedule live Karigar & HUID product walkthrough',
        'Follow up on pricing proposal & implementation plan',
        'Verify multi-branch data migration checklist',
        'Confirm CFO sign-off & onboarding kickoff date',
        'Review demo website engagement & intent spikes',
      ];

      for (let i = 0; i < tasksToCreate; i += 1) {
        const spec = taskSpecs[i % taskSpecs.length];
        const lead = allLeads[i % allLeads.length];
        const assigneeId = lead ? lead.assignedTo : allReps[i % allReps.length]._id;
        const companyId = lead ? lead.companyId : allCompanies[i % allCompanies.length]._id;

        let dueDate;
        let completedAt = null;
        if (spec.status === 'Completed') {
          dueDate = new Date(now.getTime() - randInt(rng, 2, 45) * 86_400_000);
          completedAt = new Date(dueDate.getTime() - randInt(rng, 1, 12) * 3_600_000);
        } else if (spec.overdue) {
          dueDate = new Date(now.getTime() - randInt(rng, 1, 7) * 86_400_000);
        } else if (i % 4 === 0) {
          // Due within 24h reminder window
          dueDate = new Date(now.getTime() + randInt(rng, 2, 20) * 3_600_000);
        } else {
          dueDate = new Date(now.getTime() + randInt(rng, 2, 14) * 86_400_000);
        }

        const taskDoc = await Task.create({
          title: `${taskTitles[i % taskTitles.length]} (#${i + 1})`,
          description: `Follow-up action item for ${spec.overdue ? 'overdue ' : ''}pipeline progression.`,
          assignedTo: assigneeId,
          companyId,
          leadId: lead ? lead._id : null,
          dueDate,
          status: spec.status,
          completedAt,
          createdBy: i % 3 === 0 ? demoSalesMgr._id : assigneeId,
        });
        recordCreated('tasks', taskDoc._id);
      }
    }

    await trackBatch('tasks');

    // ------------------------------------------------------------------
    // BATCH 8: NOTIFICATIONS (~250 total from real business events)
    // ------------------------------------------------------------------
    // 1. Trigger TASK_DUE_SOON via existing reminder sweep (Socket.IO uninitialized in CLI -> no client flood)
    await runReminderSweep({ now });

    // 2. Persist LEAD_ASSIGNED & LEAD_STATUS_CHANGED for seeded leads
    const allLeadsForNotifs = await Lead.find({}).sort({ createdAt: -1 }).lean();
    let notifCount = await Notification.countDocuments({});

    for (const lead of allLeadsForNotifs) {
      if (notifCount >= 250) break;

      const assignKey = `lead_assigned:${lead._id}:${lead.assignedTo}:${new Date(lead.createdAt).getTime()}`;
      const assignRes = await Notification.findOneAndUpdate(
        { dedupeKey: assignKey },
        {
          $setOnInsert: {
            recipientId: lead.assignedTo,
            type: 'LEAD_ASSIGNED',
            title: 'New Lead Assigned',
            message: `Lead "${lead.title}" has been assigned to you.`,
            entityType: 'Lead',
            entityId: lead._id,
            dedupeKey: assignKey,
            isRead: lead.status === 'Converted' || lead.status === 'Lost',
            readAt: lead.status === 'Converted' || lead.status === 'Lost' ? lead.closedAt : null,
          },
        },
        { upsert: true, returnDocument: 'after', includeResultMetadata: true },
      );
      if (assignRes?.lastErrorObject?.upserted && assignRes?.value?._id) {
        recordCreated('notifications', assignRes.value._id);
        notifCount += 1;
      }

      if (notifCount >= 250) break;

      if (lead.status !== 'New') {
        const recipients = await resolveLeadStatusRecipients({
          assignedTo: lead.assignedTo,
          actorId: null,
        });
        for (const recipientId of recipients) {
          if (notifCount >= 250) break;
          const statusKey = `lead_status:${lead._id}:${lead.status}:${new Date(lead.updatedAt).getTime()}:${recipientId}`;
          const isOld = lead.status === 'Converted' || lead.status === 'Lost';
          const statusRes = await Notification.findOneAndUpdate(
            { dedupeKey: statusKey },
            {
              $setOnInsert: {
                recipientId,
                type: 'LEAD_STATUS_CHANGED',
                title: 'Lead Status Updated',
                message: `Lead "${lead.title}" moved to ${lead.status}.`,
                entityType: 'Lead',
                entityId: lead._id,
                dedupeKey: statusKey,
                isRead: isOld,
                readAt: isOld ? lead.closedAt : null,
              },
            },
            { upsert: true, returnDocument: 'after', includeResultMetadata: true },
          );
          if (statusRes?.lastErrorObject?.upserted && statusRes?.value?._id) {
            recordCreated('notifications', statusRes.value._id);
            notifCount += 1;
          }
        }
      }
    }

    await trackBatch('notifications');

    await writeManifest(manifest);
    const finalState = await inspectDatabaseState(db, env.mongoUri);
    const totalDelta = assertStorageBudget({ baseline, current: finalState, uri: env.mongoUri });

    // Collect distribution summaries for verification report
    const [intentDist, leadStageDist, campaignStatusDist] = await Promise.all([
      Company.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$intentLevel', count: { $sum: 1 } } },
      ]),
      Lead.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Campaign.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    await disconnectDatabase();
    return {
      mode: 'seed',
      environment: {
        database: replicaInfo.databaseName,
        replicaSet: replicaInfo.setName,
        isWritablePrimary: replicaInfo.isWritablePrimary,
      },
      before: baseline,
      after: finalState,
      createdInThisRun: Object.fromEntries(
        Object.entries(runCreatedIds).map(([k, v]) => [k, v.length]),
      ),
      storageDelta: {
        additionalDataBytes: totalDelta.additionalDataBytes,
        additionalIndexBytes: totalDelta.additionalIndexBytes,
        additionalTotalBytes: totalDelta.additionalTotalBytes,
        additionalTotalMB: formatMb(totalDelta.additionalTotalBytes),
      },
      batchStorageLog,
      distributions: {
        intentLevels: Object.fromEntries(intentDist.map((d) => [d._id, d.count])),
        leadStages: Object.fromEntries(leadStageDist.map((d) => [d._id, d.count])),
        campaignStatuses: Object.fromEntries(campaignStatusDist.map((d) => [d._id, d.count])),
      },
      teamSetup: {
        salesManagers: allManagers.length,
        salesReps: allReps.length,
        marketingManagers: allMktMgrs.length,
      },
    };
  } catch (err) {
    // Automatic rollback of records created during this failed run
    await rollbackCreatedIds(runCreatedIds).catch(() => {});
    await disconnectDatabase().catch(() => {});
    throw err;
  }
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const preview = args.has('--preview');
  const rollback = args.has('--rollback');
  const result = await runSeedDemoData({ preview, rollback });
  console.log(JSON.stringify(result, null, 2));
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMainModule) {
  runCli().catch((err) => {
    console.error(`Demo data seeder failed: ${err.message}`);
    process.exitCode = 1;
  });
}
