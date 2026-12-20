'use client';

import type { ReactNode } from 'react';
import { AdminSectionNav } from '@/components/admin/admin-section-nav';
import { RoleGuard } from '@/components/role-guard';

/**
 * UX-level ADMIN gate for every /admin page. The API independently rejects
 * non-ADMIN tokens on each admin endpoint.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <AdminSectionNav />
      {children}
    </RoleGuard>
  );
}
