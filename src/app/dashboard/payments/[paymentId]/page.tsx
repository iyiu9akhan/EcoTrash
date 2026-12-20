'use client';

import { useParams } from 'next/navigation';
import { PaymentDetail } from '@/components/dashboard/payment-detail';
import { RoleGuard } from '@/components/role-guard';

export default function PaymentDetailPage() {
  const params = useParams<{ paymentId: string }>();
  const paymentId = params.paymentId;

  return (
    <RoleGuard allowedRoles={['CUSTOMER']}>
      {paymentId ? (
        <PaymentDetail paymentId={paymentId} />
      ) : (
        <p className="text-sm text-muted-foreground">Payment not found.</p>
      )}
    </RoleGuard>
  );
}
