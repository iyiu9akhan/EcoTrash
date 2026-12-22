'use client';

import { NotificationsView } from '@/components/notifications/notifications-view';
import { RoleGuard } from '@/components/role-guard';

export default function NotificationsPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      {(user) => <NotificationsView role={user.role} />}
    </RoleGuard>
  );
}
