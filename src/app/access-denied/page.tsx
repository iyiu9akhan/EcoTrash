import type { Metadata } from 'next';
import { StatusPage } from '@/components/status/status-page';

export const metadata: Metadata = {
  title: 'Access denied',
  description: 'Your EcoTrash account does not have access to this page.',
  robots: { index: false, follow: false },
};

export default function AccessDeniedPage() {
  return (
    <StatusPage
      kind="forbidden"
      title="Access denied"
      description="Your EcoTrash role cannot open this page. If you followed a link from another workspace, go back to your own dashboard. Server-side checks still protect every account."
    />
  );
}
