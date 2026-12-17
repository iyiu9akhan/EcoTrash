'use client';

import { RoleGuard } from '@/components/role-guard';

export default function OperatorPage() {
  return (
    <RoleGuard allowedRoles={['OPERATOR', 'ADMIN']}>
      {(user) => (
        <section className="card">
          <h1>Operator area</h1>
          <p>Signed in as {user.role}.</p>
          <p className="muted">
            Collection and processing workflows will be added in the next feature slice.
          </p>
        </section>
      )}
    </RoleGuard>
  );
}
