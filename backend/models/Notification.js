import mongoose from 'mongoose';
import { NOTIFICATION_ENTITY_TYPES, NOTIFICATION_TYPES } from '../config/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 500,
    },
    entityType: {
      type: String,
      required: true,
      enum: NOTIFICATION_ENTITY_TYPES,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    dedupeKey: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 200,
    },
    isRead: {
      type: Boolean,
      required: true,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'notifications',
    timestamps: true,
  },
);

notificationSchema.index({ dedupeKey: 1 }, { unique: true });
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ entityType: 1, entityId: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
