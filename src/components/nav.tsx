'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { AccountMenu } from '@/components/layout/account-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/categories', label: 'Waste Categories' },
] as const;

function isActivePath(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Public-facing header used outside the dashboard shell. */
export function Nav() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => setIsOpen(false)}
          className="min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="EcoTrash home"
        >
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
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

        <div className="flex items-center gap-2">
          <AccountMenu />
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-expanded={isOpen}
            aria-controls="public-mobile-nav"
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setIsOpen((value) => !value)}
          >
            {isOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {isOpen ? (
        <nav
          id="public-mobile-nav"
          aria-label="Primary mobile"
          className="border-t border-border/70 bg-background md:hidden"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-1 px-4 py-3 sm:px-6">
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted',
                  isActivePath(pathname, link.href) && 'bg-muted',
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
