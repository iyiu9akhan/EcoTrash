'use client';

import { ProfileForm } from '@/components/dashboard/profile-form';
import { RoleGuard } from '@/components/role-guard';

export default function ProfilePage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      {(user) => <ProfileForm user={user} />}
    </RoleGuard>
  );
}
