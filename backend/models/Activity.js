import mongoose from 'mongoose';
import {
  ACTIVITY_EVENT_TYPES,
  ACTIVITY_IDENTITY_SOURCES,
  ACTIVITY_PROCESSING_STATUSES,
} from '../config/constants.js';

export const ACTIVITY_RECORD_TYPES = Object.freeze(['activity', 'visitor_binding']);
export const ACTIVITY_RECORD_FILTER = Object.freeze({ recordType: 'activity' });
export const VISITOR_BINDING_RECORD_FILTER = Object.freeze({ recordType: 'visitor_binding' });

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
    requestedCampaignId: { type: String, trim: true, maxlength: 24 },
    requestedPublicCompanyKey: { type: String, trim: true, maxlength: 64 },
  },
  { _id: false, strict: true },
);

const activitySchema = new mongoose.Schema(
  {
    recordType: {
      type: String,
      required: true,
      enum: ACTIVITY_RECORD_TYPES,
      default: 'activity',
    },
    eventId: {
      type: String,
      trim: true,
      minlength: 36,
      maxlength: 36,
      match: [UUID_V4_REGEX, 'eventId must be a valid UUID v4.'],
      default: undefined,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default() {
        return this?.recordType === 'activity' ? null : undefined;
      },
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
      trim: true,
      minlength: 8,
      maxlength: 100,
      default: undefined,
    },
    eventType: {
      type: String,
      enum: ACTIVITY_EVENT_TYPES,
      default: undefined,
    },
    visitedPage: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 200,
      default: undefined,
    },
    timestamp: {
      type: Date,
      default() {
        return this?.recordType === 'activity' ? Date.now() : undefined;
      },
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default() {
        return this?.recordType === 'activity' ? null : undefined;
      },
    },
    identitySource: {
      type: String,
      enum: ACTIVITY_IDENTITY_SOURCES,
      default() {
        return this?.recordType === 'activity' ? 'unlinked_anonymous' : undefined;
      },
    },
    isSimulatedIdentity: {
      type: Boolean,
      default() {
        return this?.recordType === 'activity' ? false : undefined;
      },
    },
    metadata: {
      type: activityMetadataSchema,
      default() {
        return this?.recordType === 'activity' ? {} : undefined;
      },
    },
    processingStatus: {
      type: String,
      enum: ACTIVITY_PROCESSING_STATUSES,
      default() {
        return this?.recordType === 'activity' ? 'pending_processing' : undefined;
      },
    },
    scoredPoints: {
      type: Number,
      min: 0,
      max: 30,
      default() {
        return this?.recordType === 'activity' ? 0 : undefined;
      },
      validate: {
        validator: (value) => value === undefined || Number.isInteger(value),
        message: 'scoredPoints must be an integer between 0 and 30.',
      },
    },
    processedAt: {
      type: Date,
      default() {
        return this?.recordType === 'activity' ? null : undefined;
      },
    },
    processingAttempts: {
      type: Number,
      min: 0,
      default() {
        return this?.recordType === 'activity' ? 0 : undefined;
      },
      validate: {
        validator: (value) => value === undefined || Number.isInteger(value),
        message: 'processingAttempts must be a non-negative integer.',
      },
    },
    lastProcessingError: {
      type: String,
      trim: true,
      maxlength: 500,
      default() {
        return this?.recordType === 'activity' ? '' : undefined;
      },
    },
  },
  {
    collection: 'activities',
    timestamps: true,
  },
);

activitySchema.pre('validate', function validateActivityRecordType() {
  if (this.recordType === 'visitor_binding') {
    if (!this.companyId) {
      this.invalidate('companyId', 'companyId is required for visitor_binding records.');
    }
    this.eventId = undefined;
    this.sessionId = undefined;
    this.eventType = undefined;
    this.visitedPage = undefined;
    this.timestamp = undefined;
    this.campaignId = undefined;
    this.identitySource = undefined;
    this.isSimulatedIdentity = undefined;
    this.metadata = undefined;
    this.processingStatus = undefined;
    this.scoredPoints = undefined;
    this.processedAt = undefined;
    this.processingAttempts = undefined;
    this.lastProcessingError = undefined;
    return;
  }

  if (!this.eventId) {
    this.invalidate('eventId', 'eventId is required for activity records.');
  }
  if (!this.sessionId) {
    this.invalidate('sessionId', 'sessionId is required for activity records.');
  }
  if (!this.eventType) {
    this.invalidate('eventType', 'eventType is required for activity records.');
  }
  if (!this.visitedPage) {
    this.invalidate('visitedPage', 'visitedPage is required for activity records.');
  }
});

// Defense-in-depth: exclude visitor_binding sentinel docs from generic queries unless recordType is explicitly specified
function applyDefaultActivityFilter() {
  const filter = this.getFilter();
  if (!Object.prototype.hasOwnProperty.call(filter, 'recordType')) {
    this.where({ recordType: { $ne: 'visitor_binding' } });
  }
}

activitySchema.pre('find', applyDefaultActivityFilter);
activitySchema.pre('findOne', applyDefaultActivityFilter);
activitySchema.pre('countDocuments', applyDefaultActivityFilter);
activitySchema.pre('distinct', applyDefaultActivityFilter);
activitySchema.pre('aggregate', function applyAggregateActivityFilter() {
  const pipeline = this.pipeline();
  const first = pipeline[0];
  if (!first?.$match || !Object.prototype.hasOwnProperty.call(first.$match, 'recordType')) {
    pipeline.unshift({ $match: { recordType: { $ne: 'visitor_binding' } } });
  }
});

activitySchema.index(
  { eventId: 1 },
  { name: 'eventId_activity_unique', unique: true, partialFilterExpression: { recordType: 'activity' } },
);
activitySchema.index(
  { visitorId: 1 },
  { name: 'visitorId_binding_unique', unique: true, partialFilterExpression: { recordType: 'visitor_binding' } },
);
activitySchema.index({ companyId: 1, timestamp: -1 });
activitySchema.index({ visitorId: 1, sessionId: 1, timestamp: -1 });
activitySchema.index({ processingStatus: 1, createdAt: 1 });
activitySchema.index({ campaignId: 1, eventType: 1 });

const Activity = mongoose.model('Activity', activitySchema);
export default Activity;
