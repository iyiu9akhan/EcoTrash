import {
  ClipboardList,
  Home,
  LayoutDashboard,
  MapPinned,
  Recycle,
  ShieldCheck,
  Tags,
  UserRound,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: readonly NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    description: 'Requests, payments and account overview',
    icon: LayoutDashboard,
  },
  {
    href: '/dashboard/requests',
    label: 'My requests',
    description: 'Pickup requests and their status',
    icon: ClipboardList,
  },
  {
    href: '/dashboard/payments',
    label: 'Payments',
    description: 'Payment history for your collections',
    icon: Wallet,
  },
  {
    href: '/dashboard/profile',
    label: 'Profile',
    description: 'Contact details and profile image',
    icon: UserRound,
  },
  {
    href: '/operator',
    label: 'Operator',
    description: 'Collections and processing queue',
    icon: Recycle,
  },
  {
    href: '/admin',
    label: 'Admin',
    description: 'Operators, catalogue and service areas',
    icon: ShieldCheck,
  },
] as const;

export const CATALOGUE_NAV: readonly NavItem[] = [
  {
    href: '/dashboard',
    label: 'Service areas',
    description: 'Active Dhaka coverage',
    icon: MapPinned,
  },
  {
    href: '/dashboard',
    label: 'Waste categories',
    description: 'Accepted materials and rates',
    icon: Tags,
  },
] as const;

export const ACCOUNT_NAV: readonly NavItem[] = [
  {
    href: '/',
    label: 'Home',
    description: 'Public landing page',
    icon: Home,
  },
  {
    href: '/dashboard/profile',
    label: 'Profile',
    description: 'Account and contact details',
    icon: UserRound,
  },
] as const;

export function pageTitleForPath(pathname: string): string {
  if (/^\/dashboard\/requests\/new\/?$/.test(pathname)) {
    return 'New pickup request';
  }
  if (/^\/dashboard\/requests\/[^/]+\/?$/.test(pathname)) {
    return 'Request details';
  }
  if (/^\/dashboard\/payments\/[^/]+\/?$/.test(pathname)) {
    return 'Payment details';
  }

  const match = [...PRIMARY_NAV]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  return match?.label ?? 'EcoTrash';
}
