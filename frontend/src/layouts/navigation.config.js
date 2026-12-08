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

export const DASHBOARD_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Companies', to: '/companies', icon: Building2 },
  { label: 'Contacts', to: '/contacts', icon: Users },
  { label: 'Leads', to: '/leads', icon: Target },
  { label: 'Campaigns', to: '/campaigns', icon: Megaphone },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'User Management', to: '/user-management', icon: ShieldCheck },
  { label: 'Profile', to: '/profile', icon: UserCircle2 },
];
