import mongoose from 'mongoose';
import { TASK_STATUSES } from '../config/constants.js';

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: TASK_STATUSES,
      default: 'Pending',
    },
    completedAt: {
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
    collection: 'tasks',
    timestamps: true,
  },
);

taskSchema.pre('validate', function validateTaskAssociation() {
  if (!this.companyId && !this.leadId) {
    this.invalidate('companyId', 'Task must be associated with at least a companyId or leadId.');
  }
});

taskSchema.index({ assignedTo: 1, status: 1, dueDate: 1 });
taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ companyId: 1, dueDate: 1 });
taskSchema.index({ leadId: 1, dueDate: 1 });

const Task = mongoose.model('Task', taskSchema);
export default Task;
