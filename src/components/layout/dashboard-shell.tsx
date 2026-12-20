'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Home, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { AccountMenu } from '@/components/layout/account-menu';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { PRIMARY_NAV, pageTitleForPath, type NavItem } from '@/lib/navigation';
import { cn } from '@/lib/utils';

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface SidebarLinkProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}

function SidebarLink({ item, active, collapsed, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      {...(collapsed ? { title: item.label } : {})}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
          : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        collapsed && 'justify-center px-2',
      )}
    >
      <Icon className="size-4.5 shrink-0" aria-hidden="true" />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      )}
    </Link>
  );
}

interface SidebarContentProps {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}

function SidebarContent({ pathname, collapsed, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <Link
          href="/"
          {...(onNavigate ? { onClick: onNavigate } : {})}
          aria-label="EcoTrash home"
          className="min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <BrandMark compact={collapsed} onDark />
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="ml-2 grid size-9 shrink-0 place-items-center rounded-lg text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Dashboard"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p
          className={cn(
            'mb-2 px-3 text-eyebrow font-semibold uppercase text-sidebar-foreground/45',
            collapsed && 'sr-only',
          )}
        >
          Workspace
        </p>
        {PRIMARY_NAV.map((item) => (
          <SidebarLink
            key={item.href}
            item={item}
            active={isActiveRoute(pathname, item.href)}
            collapsed={collapsed}
            {...(onNavigate ? { onNavigate } : {})}
          />
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <Link
          href="/"
          {...(onNavigate ? { onClick: onNavigate } : {})}
          {...(collapsed ? { title: 'Public site' } : {})}
          className={cn(
            'flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
            collapsed && 'justify-center px-2',
          )}
        >
          <Home className="size-4.5 shrink-0" aria-hidden="true" />
          {collapsed ? <span className="sr-only">Public site</span> : 'Public site'}
        </Link>
        <p
          className={cn(
            'mt-3 px-3 text-[0.65rem] leading-relaxed text-sidebar-foreground/40',
            collapsed && 'sr-only',
          )}
        >
          Dhaka pilot · BDT (৳)
        </p>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleSidebar(): void {
    setCollapsed((previous) => !previous);
  }

  return (
    <>
      <div className="flex min-h-dvh w-full overflow-x-hidden bg-background">
        <aside
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex lg:flex-col',
            collapsed ? 'w-[4.75rem]' : 'w-[17.5rem]',
          )}
        >
          <SidebarContent pathname={pathname} collapsed={collapsed} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border/80 bg-background/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={toggleSidebar}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={collapsed}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>

            <div className="min-w-0 flex-1">
              <p className="truncate text-eyebrow font-semibold uppercase text-muted-foreground">
                EcoTrash workspace
              </p>
              <h1 className="truncate text-h3 font-semibold tracking-tight">
                {pageTitleForPath(pathname)}
              </h1>
            </div>

            <AccountMenu />
          </header>

          <main
            id="main"
            className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
          >
            <div className="mx-auto w-full max-w-6xl">
              <FadeIn key={pathname}>{children}</FadeIn>
            </div>
          </main>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[86%] max-w-xs border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Primary EcoTrash dashboard navigation
          </SheetDescription>
          <SidebarContent
            pathname={pathname}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
