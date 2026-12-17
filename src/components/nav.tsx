'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { clearAccessToken } from '@/lib/api-client';

export function Nav() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  async function handleSignOut(): Promise<void> {
    clearAccessToken();
    await authClient.signOut();
    router.push('/sign-in');
    router.refresh();
  }

  return (
    <header className="nav">
      <Link className="brand" href="/">
        EcoTrash
      </Link>
      <nav className="nav-links">
        {!isPending && session ? (
          <>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/operator">Operator</Link>
            <Link href="/admin">Admin</Link>
            <button className="link-button" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link href="/sign-in">Sign in</Link>
            <Link href="/sign-up">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
