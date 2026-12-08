import mongoose from 'mongoose';
import {
  ACTIVITY_EVENT_TYPES,
  ACTIVITY_IDENTITY_SOURCES,
  ACTIVITY_PROCESSING_STATUSES,
} from '../config/constants.js';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const activityMetadataSchema = new mongoose.Schema(
  {
    enquiryName: { type: String, trim: true, maxlength: 100 },
    enquiryEmail: { type: String, lowercase: true, trim: true, maxlength: 254 },
    enquiryPhone: { type: String, trim: true, maxlength: 20 },
    enquiryMessage: { type: String, trim: true, maxlength: 1000 },
    brochureName: { type: String, trim: true, maxlength: 120 },
    referrer: { type: String, trim: true, maxlength: 200 },
    simulatedCompanyLabel: { type: String, trim: true, maxlength: 150 },
    convertedLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    campaignAttributionVerified: { type: Boolean },
  },
  { _id: false, strict: true },
);

const activitySchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      trim: true,
      minlength: 36,
      maxlength: 36,
      match: [UUID_V4_REGEX, 'eventId must be a valid UUID v4.'],
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    visitorId: {
      type: String,
      required: true,
      trim: true,
      minlength: 36,
      maxlength: 40,
    },
    sessionId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 100,
    },
    eventType: {
      type: String,
      required: true,
      enum: ACTIVITY_EVENT_TYPES,
    },
    visitedPage: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    identitySource: {
      type: String,
      required: true,
      enum: ACTIVITY_IDENTITY_SOURCES,
      default: 'unlinked_anonymous',
    },
    isSimulatedIdentity: {
      type: Boolean,
      required: true,
      default: false,
    },
    metadata: {
      type: activityMetadataSchema,
      default: () => ({}),
    },
    processingStatus: {
      type: String,
      required: true,
      enum: ACTIVITY_PROCESSING_STATUSES,
      default: 'pending_processing',
    },
    scoredPoints: {
      type: Number,
      required: true,
      min: 0,
      max: 30,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'scoredPoints must be an integer between 0 and 30.',
      },
    },
    processedAt: {
      type: Date,
      default: null,
    },
    processingAttempts: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'processingAttempts must be a non-negative integer.',
      },
    },
    lastProcessingError: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    collection: 'activities',
    timestamps: true,
  },
);

activitySchema.index({ eventId: 1 }, { unique: true });
activitySchema.index({ companyId: 1, timestamp: -1 });
activitySchema.index({ visitorId: 1, sessionId: 1, timestamp: -1 });
activitySchema.index({ processingStatus: 1, createdAt: 1 });
activitySchema.index({ campaignId: 1, eventType: 1 });

const Activity = mongoose.model('Activity', activitySchema);
export default Activity;
