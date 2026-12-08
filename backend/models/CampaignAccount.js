import mongoose from 'mongoose';

const campaignAccountSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    matchedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    intentScoreAtSelection: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: 'intentScoreAtSelection must be an integer between 0 and 100.',
      },
    },
  },
  {
    collection: 'campaignaccounts',
    timestamps: true,
  },
);

campaignAccountSchema.index({ campaignId: 1, companyId: 1 }, { unique: true });
campaignAccountSchema.index({ companyId: 1 });

const CampaignAccount = mongoose.model('CampaignAccount', campaignAccountSchema);
export default CampaignAccount;
