'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Nav } from '@/components/nav';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SiteFooter } from '@/components/layout/site-footer';

const DASHBOARD_ROUTES = ['/dashboard', '/operator', '/admin'] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboard = DASHBOARD_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (isDashboard) {
    return <DashboardShell>{children}</DashboardShell>;
  }

  return (
    <div className="flex min-h-dvh w-full flex-col">
      <Nav />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 sm:py-10 lg:px-8"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
