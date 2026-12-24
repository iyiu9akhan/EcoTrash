'use client';

import { ClipboardList, LayoutDashboard, Recycle } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/operator/requests', label: 'Assigned requests', icon: ClipboardList },
  { href: '/operator/recycling', label: 'Recycling', icon: Recycle },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === '/operator/dashboard'
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

/** Compact section tabs for the operator workspace on every viewport. */
export function OperatorSectionNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Operator sections"
      className="mb-6 flex min-w-0 snap-x gap-1 overflow-x-auto overscroll-x-contain border-b border-border/70 px-1 pt-1 pb-2 [scrollbar-width:thin] lg:hidden"
    >
      {SECTIONS.map((section) => {
        const active = isActive(pathname, section.href);
        const Icon = section.icon;
        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-10 shrink-0 snap-start cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-3',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
