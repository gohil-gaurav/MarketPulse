import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase, syncAllModelIndexes } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { ALL_MODELS, Company, Contact, User, USER_RECORD_FILTER } from '../models/index.js';

export const DEMO_COMPANIES_FIXTURE = Object.freeze([
  {
    demoPublicKey: 'aurum-jewels-demo',
    name: 'Aurum Jewels Pvt. Ltd. (Demo)',
    website: 'https://aurum-demo.jewelerp.example',
    industry: 'Jewellery Retail',
    location: 'Mumbai',
    employeeCount: 140,
    annualRevenue: '55000000.00',
    size: 'Medium',
    status: 'Prospect',
    contact: {
      firstName: 'Kavya',
      lastName: 'Zaveri',
      email: 'kavya.zaveri@aurum-demo.example',
      phone: '+91 98201 44100',
      designation: 'Director of Retail Operations',
    },
  },
  {
    demoPublicKey: 'royal-gold-mfg-demo',
    name: 'Royal Gold Manufacturing (Demo)',
    website: 'https://royalgold-demo.jewelerp.example',
    industry: 'Jewellery Manufacturing',
    location: 'Surat',
    employeeCount: 380,
    annualRevenue: '185000000.00',
    size: 'Large',
    status: 'Prospect',
    contact: {
      firstName: 'Rohan',
      lastName: 'Patel',
      email: 'rohan.patel@royalgold-demo.example',
      phone: '+91 98250 77210',
      designation: 'VP Production & Karigar Operations',
    },
  },
  {
    demoPublicKey: 'kundan-heritage-demo',
    name: 'Kundan Heritage Wholesalers (Demo)',
    website: 'https://kundan-demo.jewelerp.example',
    industry: 'Jewellery Wholesale',
    location: 'Jaipur',
    employeeCount: 45,
    annualRevenue: '24000000.00',
    size: 'Small',
    status: 'Prospect',
    contact: {
      firstName: 'Siddharth',
      lastName: 'Rathore',
      email: 'siddharth.rathore@kundan-demo.example',
      phone: '+91 98290 33190',
      designation: 'Managing Partner',
    },
  },
]);

export async function seedDemoCompanies({ createdByUserId } = {}) {
  let ownerId = createdByUserId;
  if (!ownerId) {
    const admin = await User.findOne({ ...USER_RECORD_FILTER, role: 'Admin', isActive: true })
      .select('_id')
      .lean();
    if (!admin) {
      throw new Error('An active Admin user is required before seeding demo companies. Run npm run seed:admin first.');
    }
    ownerId = admin._id;
  }

  const results = [];
  for (const item of DEMO_COMPANIES_FIXTURE) {
    let company = await Company.findOne({ demoPublicKey: item.demoPublicKey });
    if (!company) {
      company = await Company.create({
        name: item.name,
        website: item.website,
        industry: item.industry,
        location: item.location,
        employeeCount: item.employeeCount,
        annualRevenue: mongoose.Types.Decimal128.fromString(item.annualRevenue),
        size: item.size,
        status: item.status,
        isDemoCompany: true,
        demoPublicKey: item.demoPublicKey,
        createdBy: ownerId,
      });
      results.push({ key: item.demoPublicKey, status: 'created', id: company._id.toString() });
    } else {
      results.push({ key: item.demoPublicKey, status: 'existing', id: company._id.toString() });
    }

    const existingContact = await Contact.exists({
      companyId: company._id,
      email: item.contact.email,
    });
    if (!existingContact) {
      await Contact.create({
        ...item.contact,
        companyId: company._id,
        createdBy: ownerId,
      });
    }
  }

  return results;
}

async function runCli() {
  const env = getEnv();
  if (env.isProduction) {
    throw new Error('Refusing to run demo company seeder in production.');
  }
  await connectDatabase({ uri: env.mongoUri, expectedDbName: env.expectedDbName });
  await syncAllModelIndexes(ALL_MODELS);
  try {
    const summary = await seedDemoCompanies();
    console.log('Demo companies seed complete:', JSON.stringify(summary));
  } finally {
    await disconnectDatabase();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  runCli().catch((err) => {
    console.error('Demo company seeder failed:', err.message);
    process.exitCode = 1;
  });
}
