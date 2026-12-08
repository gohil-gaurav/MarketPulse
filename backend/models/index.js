import User, { SYSTEM_SETTINGS_FILTER, USER_RECORD_FILTER } from './User.js';
import Company from './Company.js';
import Contact from './Contact.js';
import Lead from './Lead.js';
import Activity, { ACTIVITY_RECORD_FILTER, VISITOR_BINDING_RECORD_FILTER } from './Activity.js';
import Campaign from './Campaign.js';
import CampaignAccount from './CampaignAccount.js';
import Task from './Task.js';
import Notification from './Notification.js';

export const ALL_MODELS = Object.freeze([
  User,
  Company,
  Contact,
  Lead,
  Activity,
  Campaign,
  CampaignAccount,
  Task,
  Notification,
]);

export {
  User,
  USER_RECORD_FILTER,
  SYSTEM_SETTINGS_FILTER,
  Company,
  Contact,
  Lead,
  Activity,
  ACTIVITY_RECORD_FILTER,
  VISITOR_BINDING_RECORD_FILTER,
  Campaign,
  CampaignAccount,
  Task,
  Notification,
};
