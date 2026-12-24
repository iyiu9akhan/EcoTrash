'use client';

import { ClipboardList, LayoutDashboard, MapPinned, Recycle, Tags, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { href: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/requests', label: 'Requests', icon: ClipboardList },
  { href: '/admin/categories', label: 'Categories', icon: Tags },
  { href: '/admin/operators', label: 'Operators', icon: UserRound },
  { href: '/admin/areas', label: 'Service areas', icon: MapPinned },
  { href: '/admin/centers', label: 'Recycling centers', icon: Recycle },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === '/admin/dashboard'
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminSectionNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  // Centre the active tab on narrow screens and only fade edges that can scroll.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }

    const updateEdges = () => {
      const max = nav.scrollWidth - nav.clientWidth;
      const next = {
        left: nav.scrollLeft > 4,
        right: max > 4 && nav.scrollLeft < max - 4,
      };
      setEdges((previous) =>
        previous.left === next.left && previous.right === next.right ? previous : next,
      );
    };

    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) {
      nav.scrollLeft = Math.max(
        0,
        active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2,
      );
    }
    updateEdges();

    nav.addEventListener('scroll', updateEdges, { passive: true });
    const observer = new ResizeObserver(updateEdges);
    observer.observe(nav);
    return () => {
      nav.removeEventListener('scroll', updateEdges);
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <div className="relative mb-6 min-w-0 lg:hidden">
      <nav
        ref={navRef}
        aria-label="Admin sections"
        className="flex snap-x gap-1 overflow-x-auto overscroll-x-contain scroll-px-2 border-b border-border/70 px-1 pt-1 pb-2 [scrollbar-width:thin]"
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
                'inline-flex min-h-10 shrink-0 snap-start scroll-ml-2 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-3',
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
      {edges.left ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-2 left-0 w-6 bg-gradient-to-r from-background to-transparent"
        />
      ) : null}
      {edges.right ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 bottom-2 w-6 bg-gradient-to-l from-background to-transparent"
        />
      ) : null}
    </div>
  );
}
