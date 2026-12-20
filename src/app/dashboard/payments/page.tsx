'use client';

import { PaymentList } from '@/components/dashboard/payment-list';
import { RoleGuard } from '@/components/role-guard';

export default function PaymentsPage() {
  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      <PaymentList />
    </RoleGuard>
  );
}
