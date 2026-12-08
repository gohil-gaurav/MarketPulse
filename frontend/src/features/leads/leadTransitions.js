const STAGE_TRANSITIONS = Object.freeze({
  New: ['Contacted', 'Qualified', 'Lost'],
  Contacted: ['Qualified', 'Proposal', 'Lost'],
  Qualified: ['Proposal', 'Negotiation', 'Lost'],
  Proposal: ['Negotiation', 'Converted', 'Lost'],
  Negotiation: ['Converted', 'Lost'],
  Converted: [],
  Lost: ['Qualified'],
});

export function getAllowedStageTransitions(currentStatus, userRole) {
  const next = STAGE_TRANSITIONS[currentStatus] || [];
  if (currentStatus === 'Lost') {
    return userRole === 'Admin' || userRole === 'Sales Manager' ? next : [];
  }
  return next;
}
