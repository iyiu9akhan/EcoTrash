'use client';

import { WorkspaceError } from '@/components/status/workspace-error';

export default function OperatorErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <WorkspaceError error={error} retry={retry} area="operator" />;
}
