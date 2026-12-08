import mongoose from 'mongoose';
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TARGET_METRICS,
  COMPANY_SIZES,
} from '../config/constants.js';

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },
    targetIndustry: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    targetLocation: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    targetCompanySizes: {
      type: [
        {
          type: String,
          enum: COMPANY_SIZES,
        },
      ],
      default: [],
    },
    minIntentScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'minIntentScore must be an integer between 0 and 100.',
      },
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: CAMPAIGN_STATUSES,
      default: 'Draft',
    },
    targetMetric: {
      type: String,
      required: true,
      enum: CAMPAIGN_TARGET_METRICS,
      default: 'converted_leads',
    },
    targetGoal: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: 'targetGoal must be an integer >= 1.',
      },
    },
    targetReachedAt: {
      type: Date,
      default: null,
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    collection: 'campaigns',
    timestamps: true,
  },
);

campaignSchema.pre('validate', function validateCampaignDates() {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'endDate must be on or after startDate.');
  }
});

campaignSchema.index({ status: 1, isArchived: 1, startDate: -1 });
campaignSchema.index({ createdBy: 1, createdAt: -1 });

const Campaign = mongoose.model('Campaign', campaignSchema);
export default Campaign;
