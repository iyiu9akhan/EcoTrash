'use client';

import { RequestForm } from '@/components/dashboard/request-form';
import { RoleGuard } from '@/components/role-guard';

export default function RequestPickupPage() {
  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      {(user) => <RequestForm user={user} />}
    </RoleGuard>
  );
}
