import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusPage } from '@/components/status/status-page';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Sign in required',
  description: 'Sign in to your EcoTrash account to continue.',
  robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
  return (
    <StatusPage
      kind="unauthorized"
      title="Sign in to continue"
      description="This page needs a signed-in EcoTrash account. Sign in again - your session may have expired - and you will be brought back to your workspace."
      action={
        <Button asChild>
          <Link href="/sign-in">Sign in</Link>
        </Button>
      }
    />
  );
}
