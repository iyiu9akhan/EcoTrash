'use client';

import { WorkspaceError } from '@/components/status/workspace-error';

export default function DashboardErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <WorkspaceError error={error} retry={retry} area="customer" />;
}
