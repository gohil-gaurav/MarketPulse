import {
  Bell,
  Clock,
  Flame,
  RefreshCw,
  Target,
  UserCheck,
} from 'lucide-react';

export const NOTIFICATION_TYPE_META = {
  HIGH_INTENT_COMPANY: {
    label: 'High Intent',
    icon: Flame,
    variant: 'warning',
  },
  LEAD_ASSIGNED: {
    label: 'Lead Assigned',
    icon: UserCheck,
    variant: 'neutral',
  },
  TASK_DUE_SOON: {
    label: 'Follow-up Due',
    icon: Clock,
    variant: 'danger',
  },
  LEAD_STATUS_CHANGED: {
    label: 'Lead Status',
    icon: RefreshCw,
    variant: 'neutral',
  },
  CAMPAIGN_TARGET_REACHED: {
    label: 'Campaign Target',
    icon: Target,
    variant: 'success',
  },
};

export function getNotificationTypeMeta(type) {
  return (
    NOTIFICATION_TYPE_META[type] || {
      label: 'Alert',
      icon: Bell,
      variant: 'neutral',
    }
  );
}

/**
 * Returns an authorized frontend route for a notification entity, or null
 * if the user's current role does not have access to that resource page.
 */
export function resolveNotificationTargetPath(notification, userRole) {
  if (!notification?.entityType || !notification?.entityId) return null;

  switch (notification.entityType) {
    case 'Company':
      if (userRole === 'Marketing Manager') return null;
      return `/companies/${notification.entityId}`;
    case 'Lead':
      if (userRole === 'Marketing Manager') return null;
      return `/leads`;
    case 'Task':
      if (userRole === 'Marketing Manager') return null;
      return `/tasks`;
    case 'Campaign':
      if (userRole === 'Admin' || userRole === 'Marketing Manager') {
        return `/campaigns/${notification.entityId}`;
      }
      return null;
    default:
      return null;
  }
}
