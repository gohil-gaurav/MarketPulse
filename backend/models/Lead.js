import mongoose from 'mongoose';
import { LEAD_STAGES } from '../config/constants.js';
import { isValidNonNegativeDecimal128 } from '../utils/decimal.js';

const leadNoteSubSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: true },
);

const leadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: LEAD_STAGES,
      default: 'New',
    },
    estimatedValue: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      default: () => mongoose.Types.Decimal128.fromString('0.00'),
      validate: {
        validator: isValidNonNegativeDecimal128,
        message: 'estimatedValue must be a finite non-negative INR decimal with at most 2 decimal places.',
      },
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    sourceActivityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
      default: undefined,
    },
    notes: {
      type: [leadNoteSubSchema],
      default: [],
    },
    nextFollowUpAt: {
      type: Date,
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    collection: 'leads',
    timestamps: true,
  },
);

leadSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
leadSchema.index({ companyId: 1, status: 1 });
leadSchema.index({ campaignId: 1, status: 1 });
leadSchema.index({ createdAt: -1, status: 1 });
leadSchema.index({ contactId: 1 });
leadSchema.index(
  { sourceActivityId: 1 },
  {
    unique: true,
    partialFilterExpression: { sourceActivityId: { $type: 'objectId' } },
  },
);

const Lead = mongoose.model('Lead', leadSchema);
export default Lead;
