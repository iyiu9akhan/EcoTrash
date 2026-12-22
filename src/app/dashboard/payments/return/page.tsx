'use client';

import { Suspense } from 'react';
import { DashboardLoading } from '@/components/dashboard/feedback';
import { PaymentReturnView } from '@/components/dashboard/payment-return';
import { RoleGuard } from '@/components/role-guard';

export default function PaymentReturnPage() {
  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      <Suspense fallback={<DashboardLoading label="Loading payment result…" rows={3} />}>
        <PaymentReturnView />
      </Suspense>
    </RoleGuard>
  );
}
