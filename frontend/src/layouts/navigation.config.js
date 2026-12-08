import {
  Bell,
  Building2,
  CheckSquare,
  LayoutDashboard,
  Megaphone,
  ShieldCheck,
  Target,
  UserCircle2,
  Users,
} from 'lucide-react';

export const ALL_STAFF_ROLES = ['Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager'];

export const DASHBOARD_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, roles: ALL_STAFF_ROLES },
  { label: 'Companies', to: '/companies', icon: Building2, roles: ALL_STAFF_ROLES },
  {
    label: 'Contacts',
    to: '/contacts',
    icon: Users,
    roles: ['Admin', 'Sales Manager', 'Sales Representative'],
  },
  {
    label: 'Leads',
    to: '/leads',
    icon: Target,
    roles: ['Admin', 'Sales Manager', 'Sales Representative'],
  },
  {
    label: 'Campaigns',
    to: '/campaigns',
    icon: Megaphone,
    roles: ['Admin', 'Marketing Manager'],
  },
  {
    label: 'Tasks',
    to: '/tasks',
    icon: CheckSquare,
    roles: ['Admin', 'Sales Manager', 'Sales Representative'],
  },
  { label: 'Notifications', to: '/notifications', icon: Bell, roles: ALL_STAFF_ROLES },
  { label: 'User Management', to: '/user-management', icon: ShieldCheck, roles: ['Admin'] },
  { label: 'Profile', to: '/profile', icon: UserCircle2, roles: ALL_STAFF_ROLES },
];

export function getNavItemsForRole(role) {
  if (!role) return [];
  return DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(role));
}
