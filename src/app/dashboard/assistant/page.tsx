'use client';

import { AssistantChat } from '@/components/assistant/assistant-chat';
import { RoleGuard } from '@/components/role-guard';

export default function AssistantPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN', 'OPERATOR', 'CUSTOMER']}>
      <AssistantChat />
    </RoleGuard>
  );
}
