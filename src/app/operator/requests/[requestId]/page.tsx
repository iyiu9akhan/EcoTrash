'use client';

import { useParams } from 'next/navigation';
import { OperatorRequestDetail } from '@/components/operator/operator-request-detail';
import { RoleGuard } from '@/components/role-guard';

export default function OperatorRequestDetailPage() {
  const params = useParams<{ requestId: string }>();
  const requestId = params.requestId;

  return (
    <RoleGuard allowedRoles={['OPERATOR', 'ADMIN']}>
      {(user) =>
        requestId ? (
          <OperatorRequestDetail
            requestId={requestId}
            canOperate={user.role === 'OPERATOR'}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Request not found.</p>
        )
      }
    </RoleGuard>
  );
}
