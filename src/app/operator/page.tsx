'use client';

import { RoleGuard } from '@/components/role-guard';

export default function OperatorPage() {
  return (
    <RoleGuard allowedRoles={['OPERATOR', 'ADMIN']}>
      {(user) => (
        <section className="card mr-auto w-full max-w-2xl min-w-0">
          <h1 className="text-h3">Operator area</h1>
          <p className="mt-2 text-sm text-muted-foreground">Signed in as {user.role}.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Collection and processing workflows will be added in the next feature slice.
          </p>
        </section>
      )}
    </RoleGuard>
  );
}
