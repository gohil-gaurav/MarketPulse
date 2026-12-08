export const USER_ROLES = Object.freeze([
  'Admin',
  'Sales Manager',
  'Sales Representative',
  'Marketing Manager',
]);

export const LEAD_STAGES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
]);

export const CAMPAIGN_STATUSES = Object.freeze(['Draft', 'Active', 'Completed']);

export const TASK_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed', 'Overdue']);

export const COMPANY_SIZES = Object.freeze(['Small', 'Medium', 'Large']);

export const COMPANY_STATUSES = Object.freeze(['Prospect', 'Customer', 'Inactive']);

export const INTENT_LEVELS = Object.freeze([
  { label: 'Low Intent', min: 0, max: 39 },
  { label: 'Medium Intent', min: 40, max: 69 },
  { label: 'High Intent', min: 70, max: 100 },
]);
