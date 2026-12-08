import mongoose from 'mongoose';
import { MAX_ACTIVE_SESSIONS, USER_RECORD_TYPES, USER_ROLES } from '../config/constants.js';

export const USER_RECORD_FILTER = Object.freeze({ recordType: 'user' });
export const SYSTEM_SETTINGS_FILTER = Object.freeze({
  recordType: 'system_settings',
  settingsKey: 'global',
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$.{53}$/;

const sessionSubSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      trim: true,
      minlength: 36,
      maxlength: 36,
    },
    issuedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const systemSettingsSubSchema = new mongoose.Schema(
  {
    organizationName: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    reminderWindowHours: {
      type: Number,
      min: 1,
      max: 168,
      validate: {
        validator: Number.isInteger,
        message: 'reminderWindowHours must be an integer.',
      },
    },
    adminGuardVersion: {
      type: Number,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'adminGuardVersion must be a non-negative integer.',
      },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    recordType: {
      type: String,
      required: true,
      enum: USER_RECORD_TYPES,
      default: 'user',
    },
    name: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
      default: undefined,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
      default: undefined,
    },
    passwordHash: {
      type: String,
      select: false,
      default: undefined,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default() {
        return this?.recordType === 'user' ? 'Sales Representative' : undefined;
      },
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default() {
        return this?.recordType === 'user' ? '' : undefined;
      },
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default() {
        return this?.recordType === 'user' ? null : undefined;
      },
    },
    isActive: {
      type: Boolean,
      default() {
        return this?.recordType === 'user' ? true : undefined;
      },
    },
    sessions: {
      type: [sessionSubSchema],
      select: false,
      default() {
        return this?.recordType === 'user' ? [] : undefined;
      },
    },
    lastLoginAt: {
      type: Date,
      default() {
        return this?.recordType === 'user' ? null : undefined;
      },
    },
    settingsKey: {
      type: String,
      enum: ['global'],
      default: undefined,
    },
    systemSettings: {
      type: systemSettingsSubSchema,
      default() {
        return this?.recordType === 'system_settings'
          ? {
              organizationName: 'MarketPulse',
              reminderWindowHours: 24,
              adminGuardVersion: 0,
            }
          : undefined;
      },
    },
  },
  {
    collection: 'users',
    timestamps: true,
  },
);

userSchema.pre('validate', function validateUserOrSettings() {
  if (this.recordType === 'user') {
    if (!this.name) this.invalidate('name', 'Name is required for user records.');
    if (!this.email) this.invalidate('email', 'Email is required for user records.');
    if (!this.passwordHash) {
      this.invalidate('passwordHash', 'Password hash is required for user records.');
    } else if (!BCRYPT_HASH_REGEX.test(this.passwordHash)) {
      this.invalidate('passwordHash', 'passwordHash must be a valid bcrypt hash.');
    }
    if (!this.role) this.invalidate('role', 'Role is required for user records.');
    if (typeof this.isActive !== 'boolean') {
      this.invalidate('isActive', 'isActive is required for user records.');
    }

    if (this.role !== 'Sales Representative' && this.managerId != null) {
      this.invalidate('managerId', 'managerId is valid only for Sales Representative accounts.');
    }

    if (Array.isArray(this.sessions) && this.sessions.length > MAX_ACTIVE_SESSIONS) {
      this.invalidate('sessions', `At most ${MAX_ACTIVE_SESSIONS} active sessions may be embedded.`);
    }

    if (this.settingsKey !== undefined) {
      this.invalidate('settingsKey', 'settingsKey is forbidden on user records.');
    }
    if (this.systemSettings !== undefined) {
      this.invalidate('systemSettings', 'systemSettings is forbidden on user records.');
    }
    return;
  }

  if (this.recordType === 'system_settings') {
    if (this.settingsKey !== 'global') {
      this.invalidate('settingsKey', 'settingsKey must be "global" for system_settings records.');
    }

    const settings = this.systemSettings || {};
    if (!settings.organizationName) {
      this.invalidate('systemSettings.organizationName', 'organizationName is required.');
    }
    if (typeof settings.reminderWindowHours !== 'number') {
      this.invalidate('systemSettings.reminderWindowHours', 'reminderWindowHours is required.');
    }
    if (settings.adminGuardVersion === undefined) {
      settings.adminGuardVersion = 0;
    }
    this.systemSettings = settings;

    const forbiddenUserFields = [
      'name',
      'email',
      'passwordHash',
      'role',
      'phone',
      'managerId',
      'isActive',
      'sessions',
      'lastLoginAt',
    ];
    for (const field of forbiddenUserFields) {
      if (this[field] !== undefined) {
        this.invalidate(field, `${field} is forbidden on system_settings records.`);
      }
    }
  }
});

// Defense-in-depth SAFE-05 guard: callers MUST still pass explicit USER_RECORD_FILTER in services.
userSchema.pre(/^find|count/, function enforceUserRecordTypeFilter() {
  const filter = this.getFilter();
  if (filter && filter.recordType === undefined) {
    this.where({ recordType: 'user' });
  }
});

userSchema.pre('aggregate', function enforceUserAggregateRecordType() {
  const pipeline = this.pipeline();
  const firstStage = pipeline[0];
  const hasExplicitRecordTypeMatch =
    firstStage &&
    firstStage.$match &&
    Object.prototype.hasOwnProperty.call(firstStage.$match, 'recordType');

  if (!hasExplicitRecordTypeMatch) {
    pipeline.unshift({ $match: { recordType: 'user' } });
  }
});

userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { recordType: 'user' } },
);
userSchema.index(
  { settingsKey: 1 },
  { unique: true, partialFilterExpression: { recordType: 'system_settings' } },
);
userSchema.index({ recordType: 1, role: 1, isActive: 1 });
userSchema.index({ recordType: 1, managerId: 1, role: 1, isActive: 1 });
userSchema.index({ 'sessions.sessionId': 1 }, { sparse: true });

const User = mongoose.model('User', userSchema);
export default User;
