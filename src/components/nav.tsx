'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { AccountMenu } from '@/components/layout/account-menu';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Waste Categories' },
] as const;

function isActivePath(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Public-facing header used outside the dashboard shell. */
export function Nav() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [isOpen, setIsOpen] = useState(false);

  // A route change (including browser back/forward) always closes the sheet.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="min-w-0 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="EcoTrash home"
        >
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {PUBLIC_LINKS.map((link) => (
            <Button
              key={link.href}
              asChild
              variant="ghost"
              size="sm"
              className={cn(
                isActivePath(pathname, link.href) && 'bg-muted text-foreground',
              )}
            >
              <Link href={link.href} aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}>
                {link.label}
              </Link>
            </Button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <AccountMenu />
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-expanded={isOpen}
            aria-controls="public-mobile-nav"
            aria-haspopup="dialog"
            aria-label="Open navigation"
            onClick={() => setIsOpen(true)}
          >
            <Menu />
          </Button>
        </div>
      </div>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="right"
          id="public-mobile-nav"
          className="w-[86%] max-w-sm pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Public EcoTrash navigation
          </SheetDescription>

          <nav aria-label="Primary mobile" className="grid gap-1">
            {PUBLIC_LINKS.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'bg-muted text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {!session ? (
            <div className="mt-auto grid gap-2 border-t border-border/70 pt-4">
              <Button asChild variant="outline" className="w-full">
                <Link href="/sign-in" onClick={() => setIsOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button asChild className="w-full">
                <Link href="/sign-up" onClick={() => setIsOpen(false)}>
                  Create account
                </Link>
              </Button>
            </div>
          ) : (
            <p className="mt-auto truncate border-t border-border/70 pt-4 text-xs text-muted-foreground">
              Signed in as {session.user.email}
            </p>
          )}
        </SheetContent>
      </Sheet>
    </header>
  );
}
