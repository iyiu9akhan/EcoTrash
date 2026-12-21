'use client';

import type { ReactNode } from 'react';
import { OperatorSectionNav } from '@/components/operator/operator-section-nav';
import { RoleGuard } from '@/components/role-guard';

/**
 * UX-level OPERATOR/ADMIN gate for every /operator page. The API independently
 * enforces assignment ownership and role on each operator endpoint.
 */
export default function OperatorLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={['OPERATOR', 'ADMIN']}>
      <OperatorSectionNav />
      {children}
    </RoleGuard>
  );
}
