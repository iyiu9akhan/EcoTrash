'use client';

import { CustomerOverview } from '@/components/dashboard/customer-overview';
import { WorkspaceOverview } from '@/components/dashboard/workspace-overview';
import { RoleGuard } from '@/components/role-guard';
import type { ApiUser } from '@/lib/api-client';

function Dashboard({ user }: { user: ApiUser }) {
  return user.role === 'CUSTOMER' ? (
    <CustomerOverview />
  ) : (
    <WorkspaceOverview user={user} />
  );
}

export default function DashboardPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      {(user) => <Dashboard user={user} />}
    </RoleGuard>
  );
}
