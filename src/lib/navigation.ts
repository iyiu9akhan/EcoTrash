import {
  Bell,
  Bot,
  ClipboardList,
  LayoutDashboard,
  MapPinned,
  Recycle,
  ShieldCheck,
  Tags,
  UserRound,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from './api-client';

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: readonly NavItem[];
}

const CUSTOMER_ITEMS: readonly NavItem[] = [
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
];

const OPERATOR_ITEMS: readonly NavItem[] = [
  {
    href: '/operator/dashboard',
    label: 'Overview',
    description: 'Queue KPIs and recent assigned pickups',
    icon: LayoutDashboard,
  },
  {
    href: '/operator/requests',
    label: 'Assigned requests',
    description: 'Schedule pickups and capture collections',
    icon: ClipboardList,
  },
  {
    href: '/operator/recycling',
    label: 'Recycling',
    description: 'Process paid collections per category',
    icon: Recycle,
  },
];

const ADMIN_ITEMS: readonly NavItem[] = [
  {
    href: '/admin/dashboard',
    label: 'Admin overview',
    description: 'Platform metrics and quick links',
    icon: ShieldCheck,
  },
  {
    href: '/admin/requests',
    label: 'Collection requests',
    description: 'Review, approve, reject and reassign',
    icon: ClipboardList,
  },
  {
    href: '/admin/categories',
    label: 'Waste categories',
    description: 'Materials, images and BDT rates',
    icon: Tags,
  },
  {
    href: '/admin/operators',
    label: 'Operators',
    description: 'Operator accounts and assignments',
    icon: UserRound,
  },
  {
    href: '/admin/areas',
    label: 'Service areas',
    description: 'Dhaka pickup zones',
    icon: MapPinned,
  },
  {
    href: '/admin/centers',
    label: 'Recycling centers',
    description: 'Facilities and accepted materials',
    icon: Recycle,
  },
];

const PROFILE_ITEMS: readonly NavItem[] = [
  {
    href: '/dashboard/profile',
    label: 'Profile',
    description: 'Contact details and profile image',
    icon: UserRound,
  },
];

const ASSISTANT_ITEM: NavItem = {
  href: '/dashboard/assistant',
  label: 'Recycling assistant',
  description: 'General recycling and waste guidance',
  icon: Bot,
};

const NOTIFICATIONS_ITEM: NavItem = {
  href: '/dashboard/notifications',
  label: 'Notifications',
  description: 'Updates about your requests and payments',
  icon: Bell,
};

/** Every navigable item, used for page titles independent of the viewer role. */
const ALL_NAV_ITEMS: readonly NavItem[] = [
  ...CUSTOMER_ITEMS,
  ...OPERATOR_ITEMS,
  ...ADMIN_ITEMS,
  ...PROFILE_ITEMS,
  ASSISTANT_ITEM,
  NOTIFICATIONS_ITEM,
];

/**
 * Strictly role-scoped sidebar groups. A CUSTOMER never sees operator or admin
 * entries, an OPERATOR never sees admin or customer-only entries, and an ADMIN
 * never sees customer-only or operator-only entries.
 */
export function navGroupsForRole(role: Role | null | undefined): readonly NavGroup[] {
  switch (role) {
    case 'CUSTOMER':
      return [
        { label: 'Workspace', items: [...CUSTOMER_ITEMS, ASSISTANT_ITEM] },
        { label: 'Account', items: [NOTIFICATIONS_ITEM, ...PROFILE_ITEMS] },
      ];
    case 'OPERATOR':
      return [
        { label: 'Operator workspace', items: [...OPERATOR_ITEMS, ASSISTANT_ITEM] },
        { label: 'Account', items: [NOTIFICATIONS_ITEM, ...PROFILE_ITEMS] },
      ];
    case 'ADMIN':
      return [
        { label: 'Admin workspace', items: [...ADMIN_ITEMS, ASSISTANT_ITEM] },
        { label: 'Account', items: [NOTIFICATIONS_ITEM, ...PROFILE_ITEMS] },
      ];
    default:
      return [];
  }
}

export function navItemsForRole(role: Role | null | undefined): readonly NavItem[] {
  return navGroupsForRole(role).flatMap((group) => group.items);
}

/** Root workspace links are exact-match only; nested links use a prefix match. */
export function isRootNavHref(href: string): boolean {
  return (
    href === '/dashboard' ||
    href === '/admin' ||
    href === '/admin/dashboard' ||
    href === '/operator' ||
    href === '/operator/dashboard'
  );
}

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

function matchesPath(normalizedPathname: string, href: string): boolean {
  return isRootNavHref(href)
    ? normalizedPathname === href
    : normalizedPathname === href || normalizedPathname.startsWith(`${href}/`);
}

/**
 * Returns the single most specific href for the current pathname. Exact
 * matching for root routes stops `/dashboard` from staying active on
 * `/dashboard/requests`; longest-prefix wins for nested routes.
 */
export function activeNavHref(
  pathname: string,
  items: readonly NavItem[],
): string | null {
  const normalized = normalizePathname(pathname);
  let active: NavItem | null = null;

  for (const item of items) {
    if (!matchesPath(normalized, item.href)) {
      continue;
    }
    if (active === null || item.href.length > active.href.length) {
      active = item;
    }
  }

  return active?.href ?? null;
}

export function pageTitleForPath(pathname: string): string {
  if (/^\/dashboard\/request-pickup\/?$/.test(pathname)) {
    return 'New pickup request';
  }
  if (/^\/operator\/recycling\/?$/.test(pathname)) {
    return 'Recycling';
  }
  if (/^\/dashboard\/requests\/new\/?$/.test(pathname)) {
    return 'New pickup request';
  }
  if (/^\/dashboard\/requests\/[^/]+\/?$/.test(pathname)) {
    return 'Request details';
  }
  if (/^\/dashboard\/payments\/[^/]+\/?$/.test(pathname)) {
    return 'Payment details';
  }
  if (/^\/admin\/requests\/[^/]+\/?$/.test(pathname)) {
    return 'Request review';
  }
  if (/^\/operator\/requests\/[^/]+\/?$/.test(pathname)) {
    return 'Assigned request';
  }
  if (/^\/operator\/requests\/?$/.test(pathname)) {
    return 'Assigned requests';
  }
  if (/^\/operator\/?$/.test(pathname)) {
    return 'Operator overview';
  }
  if (/^\/admin\/requests\/?$/.test(pathname)) {
    return 'Collection requests';
  }
  if (/^\/admin\/categories\/?$/.test(pathname)) {
    return 'Waste categories';
  }
  if (/^\/admin\/operators\/?$/.test(pathname)) {
    return 'Operators';
  }
  if (/^\/admin\/areas\/?$/.test(pathname)) {
    return 'Service areas';
  }
  if (/^\/admin\/centers\/?$/.test(pathname)) {
    return 'Recycling centers';
  }
  if (/^\/admin\/?$/.test(pathname)) {
    return 'Admin overview';
  }

  const match = [...ALL_NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) =>
        pathname === item.href ||
        (!isRootNavHref(item.href) && pathname.startsWith(`${item.href}/`)),
    );

  return match?.label ?? 'EcoTrash';
}
