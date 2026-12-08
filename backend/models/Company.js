import mongoose from 'mongoose';
import { COMPANY_SIZES, COMPANY_STATUSES, INTENT_LEVELS } from '../config/constants.js';
import { isValidNonNegativeDecimal128 } from '../utils/decimal.js';

const DEMO_PUBLIC_KEY_REGEX = /^[a-z0-9-]{3,64}$/;
const WEBSITE_URL_REGEX = /^https?:\/\/.+/i;

const intentBreakdownSchema = new mongoose.Schema(
  {
    homepageVisits: { type: Number, default: 0, min: 0 },
    productVisits: { type: Number, default: 0, min: 0 },
    pricingVisits: { type: Number, default: 0, min: 0 },
    brochureDownloads: { type: Number, default: 0, min: 0 },
    contactSubmissions: { type: Number, default: 0, min: 0 },
    repeatedVisits: { type: Number, default: 0, min: 0 },
    rawPoints: { type: Number, default: 0, min: 0 },
    cappedPoints: { type: Number, default: 0, min: 0, max: 100 },
    lastCalculatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    website: {
      type: String,
      trim: true,
      maxlength: 255,
      default: '',
      validate: {
        validator: (value) => value === '' || WEBSITE_URL_REGEX.test(value),
        message: 'Website must start with http:// or https:// when provided.',
      },
    },
    industry: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    employeeCount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'employeeCount must be an integer.',
      },
    },
    annualRevenue: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      validate: {
        validator: isValidNonNegativeDecimal128,
        message: 'annualRevenue must be a finite non-negative INR decimal with at most 2 decimal places.',
      },
    },
    size: {
      type: String,
      required: true,
      enum: COMPANY_SIZES,
    },
    status: {
      type: String,
      required: true,
      enum: COMPANY_STATUSES,
      default: 'Prospect',
    },
    intentScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'intentScore must be an integer between 0 and 100.',
      },
    },
    intentLevel: {
      type: String,
      required: true,
      enum: INTENT_LEVELS,
      default: 'Low Intent',
    },
    intentBreakdown: {
      type: intentBreakdownSchema,
      required: true,
      default: () => ({}),
    },
    isDemoCompany: {
      type: Boolean,
      required: true,
      default: false,
    },
    demoPublicKey: {
      type: String,
      lowercase: true,
      trim: true,
      default: undefined,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'companies',
    timestamps: true,
  },
);

companySchema.pre('validate', function validateDemoFields() {
  if (this.isDemoCompany) {
    if (!this.demoPublicKey || !DEMO_PUBLIC_KEY_REGEX.test(this.demoPublicKey)) {
      this.invalidate(
        'demoPublicKey',
        'demoPublicKey is required for demo companies and must match ^[a-z0-9-]{3,64}$.',
      );
    }
  } else if (this.demoPublicKey !== undefined) {
    this.invalidate('demoPublicKey', 'demoPublicKey is allowed only when isDemoCompany is true.');
  }
});

companySchema.index({ isArchived: 1, assignedTo: 1, intentScore: -1 });
companySchema.index({ isArchived: 1, industry: 1, location: 1, size: 1, status: 1 });
companySchema.index({ isArchived: 1, annualRevenue: -1 });
companySchema.index({ name: 1 });
companySchema.index(
  { demoPublicKey: 1 },
  {
    unique: true,
    partialFilterExpression: { isDemoCompany: true, demoPublicKey: { $type: 'string' } },
  },
);
companySchema.index({ isDemoCompany: 1, isArchived: 1, name: 1 });

const Company = mongoose.model('Company', companySchema);
export default Company;
