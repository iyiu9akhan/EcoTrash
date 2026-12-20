'use client';

import { useParams } from 'next/navigation';
import { AdminRequestDetail } from '@/components/admin/admin-request-detail';

export default function AdminRequestDetailPage() {
  const params = useParams<{ requestId: string }>();
  const requestId = params.requestId;

  return requestId ? (
    <AdminRequestDetail requestId={requestId} />
  ) : (
    <p className="text-sm text-muted-foreground">Request not found.</p>
  );
}
