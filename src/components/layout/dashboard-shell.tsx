'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Home, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { AccountMenu } from '@/components/layout/account-menu';
import { NotificationBell } from '@/components/layout/notification-bell';
import { FadeIn } from '@/components/motion/fade-in';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  activeNavHref,
  navGroupsForRole,
  pageTitleForPath,
  type NavItem,
} from '@/lib/navigation';
import { useCurrentUser } from '@/lib/use-current-user';
import type { Role } from '@/lib/api-client';
import { cn } from '@/lib/utils';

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
        'group flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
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

function SidebarNavSkeleton({ collapsed }: { collapsed: boolean }) {
  return (
    <div role="status" aria-live="polite" className="space-y-2 py-1">
      <span className="sr-only">Loading your workspace navigation…</span>
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className={cn(
            'h-10 animate-pulse rounded-xl bg-sidebar-accent/45',
            collapsed && 'mx-auto w-10',
          )}
        />
      ))}
    </div>
  );
}

interface SidebarContentProps {
  pathname: string;
  collapsed: boolean;
  role: Role | null | undefined;
  isRoleLoading: boolean;
  onNavigate?: () => void;
}

function SidebarContent({
  pathname,
  collapsed,
  role,
  isRoleLoading,
  onNavigate,
}: SidebarContentProps) {
  const groups = navGroupsForRole(role);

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
          className="min-w-0 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <BrandMark compact={collapsed} onDark />
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="ml-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3 py-4">
        {isRoleLoading ? (
          <SidebarNavSkeleton collapsed={collapsed} />
        ) : groups.length === 0 ? (
          <div className={cn('px-3 py-1 text-sm text-sidebar-foreground/60', collapsed && 'sr-only')}>
            <p>Sign in to see your workspace.</p>
            <Link
              href="/sign-in"
              {...(onNavigate ? { onClick: onNavigate } : {})}
              className="mt-2 inline-flex cursor-pointer font-medium text-sidebar-primary hover:underline"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => {
              const active = activeNavHref(pathname, group.items);
              return (
                <div key={group.label}>
                  <p
                    className={cn(
                      'mb-2 px-3 text-eyebrow font-semibold uppercase text-sidebar-foreground/60',
                      collapsed && 'sr-only',
                    )}
                  >
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <SidebarLink
                        key={item.href}
                        item={item}
                        active={active === item.href}
                        collapsed={collapsed}
                        {...(onNavigate ? { onNavigate } : {})}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      <div className="border-t border-sidebar-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href="/"
          {...(onNavigate ? { onClick: onNavigate } : {})}
          {...(collapsed ? { title: 'Public site' } : {})}
          className={cn(
            'flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
            collapsed && 'justify-center px-2',
          )}
        >
          <Home className="size-4.5 shrink-0" aria-hidden="true" />
          {collapsed ? <span className="sr-only">Public site</span> : 'Public site'}
        </Link>
        <p
          className={cn(
            'mt-3 px-3 text-[0.65rem] leading-relaxed text-sidebar-foreground/55',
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
  const { session, user, isLoading, error } = useCurrentUser();
  // `useCurrentUser` flips its profile-loading flag inside an effect, so treat
  // "session exists but the profile has not arrived yet" as loading too. This
  // prevents a one-frame flash of the signed-out navigation.
  const isRoleLoading =
    isLoading || (Boolean(session?.user.id) && user === null && error === null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the drawer on any route change, including back/forward navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleSidebar(): void {
    setCollapsed((previous) => !previous);
  }

  return (
    <>
      <div className="flex min-h-dvh w-full overflow-x-clip bg-background">
        <aside
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex lg:flex-col',
            collapsed ? 'w-[4.75rem]' : 'w-[17.5rem]',
          )}
        >
          <SidebarContent
            pathname={pathname}
            collapsed={collapsed}
            role={user?.role}
            isRoleLoading={isRoleLoading}
          />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-50 flex min-h-16 min-w-0 items-center gap-2 border-b border-border/80 bg-background/85 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              aria-controls="dashboard-mobile-nav"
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

            <NotificationBell enabled={Boolean(user)} role={user?.role} />
            <ThemeToggle />
            <AccountMenu />
          </header>

          <main
            id="main"
            tabIndex={-1}
            className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
          >
            <div className="mx-auto w-full min-w-0 max-w-6xl">
              <FadeIn key={pathname} className="min-w-0">
                {children}
              </FadeIn>
            </div>
          </main>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          id="dashboard-mobile-nav"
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
            role={user?.role}
            isRoleLoading={isRoleLoading}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
