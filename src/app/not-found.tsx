import type { Metadata } from 'next';
import { StatusPage } from '@/components/status/status-page';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The EcoTrash page you requested does not exist or has moved.',
};

export default function NotFound() {
  return (
    <StatusPage
      kind="not-found"
      title="We could not find that page"
      description="The link may be broken, the request may have been removed, or the address may have a typo. Your account and data are unaffected."
    />
  );
}
