'use client';

import { useParams } from 'next/navigation';
import { RequestDetail } from '@/components/dashboard/request-detail';
import { RoleGuard } from '@/components/role-guard';

export default function RequestDetailPage() {
  const params = useParams<{ requestId: string }>();
  const requestId = params.requestId;

  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      {requestId ? (
        <RequestDetail requestId={requestId} />
      ) : (
        <p className="text-sm text-muted-foreground">Request not found.</p>
      )}
    </RoleGuard>
  );
}
