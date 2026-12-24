'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { clearAccessToken } from '@/lib/api-client';
import { homeLabelForRole, homeRouteForRole } from '@/lib/role-routes';
import { clearSessionHint } from '@/lib/session-hint';
import { useCurrentUser } from '@/lib/use-current-user';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function initials(name: string | undefined): string {
  if (!name) {
    return 'ET';
  }

  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AccountMenu() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { user: profile, avatarUrl: resolvedAvatarUrl, isProfileHydrating } = useCurrentUser();
  const homeHref = homeRouteForRole(profile?.role);
  const homeLabel = homeLabelForRole(profile?.role);

  async function handleSignOut(): Promise<void> {
    clearAccessToken();
    try {
      await authClient.signOut();
    } catch {
      // Local session teardown still proceeds if the network call fails.
    } finally {
      clearAccessToken();
      clearSessionHint();
      router.push('/sign-in');
      router.refresh();
    }
  }

  if (isPending) {
    return (
      <div role="status" className="hidden h-9 w-24 animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:block">
        <span className="sr-only">Loading account…</span>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="hidden items-center gap-1.5 sm:flex">
        <Button asChild variant="ghost" size="sm">
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/sign-up">Register</Link>
        </Button>
      </div>
    );
  }

  const user = session.user;
  // Wait for the backend profile before painting an avatar: rendering the
  // OAuth picture first and swapping it for a saved custom image afterwards is
  // the visible reload flicker. Custom image > Google picture > initials.
  const avatarUrl = isProfileHydrating ? null : resolvedAvatarUrl;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Open account menu"
        >
          <Avatar className="size-9 border border-border">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile">
            <UserRound />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={homeHref}>
            <LayoutDashboard />
            {homeLabel}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void handleSignOut()}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
