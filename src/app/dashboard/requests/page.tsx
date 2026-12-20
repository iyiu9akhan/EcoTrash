'use client';

import { RequestList } from '@/components/dashboard/request-list';
import { RoleGuard } from '@/components/role-guard';

export default function RequestsPage() {
  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      <RequestList />
    </RoleGuard>
  );
}
