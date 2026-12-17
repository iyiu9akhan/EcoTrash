'use client';

import { RoleGuard } from '@/components/role-guard';
import type { ApiUser } from '@/lib/api-client';

function Dashboard({ user }: { user: ApiUser }) {
  return (
    <section className="card">
      <h1>Dashboard</h1>
      <dl className="details">
        <dt>Role</dt>
        <dd>{user.role}</dd>
        <dt>Account</dt>
        <dd>{user.isActive ? 'Active' : 'Disabled'}</dd>
        <dt>Phone</dt>
        <dd>{user.phone ?? 'Not set'}</dd>
      </dl>
      <p className="muted">
        Role and account state are read from the server on every request.
      </p>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      {(user) => <Dashboard user={user} />}
    </RoleGuard>
  );
}
