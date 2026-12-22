'use client';

import { AdminDashboard } from '@/components/dashboard/admin-dashboard';
import { CustomerOverview } from '@/components/dashboard/customer-overview';
import { OperatorDashboard } from '@/components/dashboard/operator-dashboard';
import { RoleGuard } from '@/components/role-guard';
import type { ApiUser } from '@/lib/api-client';

/**
 * Shared /dashboard route. The server profile picks the role view; each view
 * links into that role's canonical console (/admin or /operator) while
 * CUSTOMER treats /dashboard as home.
 */
function Dashboard({ user }: { user: ApiUser }) {
  switch (user.role) {
    case 'ADMIN':
      return <AdminDashboard />;
    case 'OPERATOR':
      return <OperatorDashboard />;
    default:
      return <CustomerOverview />;
  }
}

export default function DashboardPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      {(user) => <Dashboard user={user} />}
    </RoleGuard>
  );
}
