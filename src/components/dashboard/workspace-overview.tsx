'use client';

import { ShieldCheck, UserRound, Wrench } from 'lucide-react';
import Link from 'next/link';
import { DashboardPageHeader } from './page-header';
import { DetailRow, Panel } from './panel';
import { Button } from '@/components/ui/button';
import type { ApiUser } from '@/lib/api-client';

export function WorkspaceOverview({ user }: { user: ApiUser }) {
  const isAdmin = user.role === 'ADMIN';

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Workspace"
        title={isAdmin ? 'Admin workspace' : 'Operator workspace'}
        description="Your role and account details, read from the EcoTrash server."
      />

      <div className="grid min-w-0 items-start gap-5 md:grid-cols-2">
        <Panel
          title="Operations"
          description={
            isAdmin
              ? 'Manage operators, the waste catalogue and service areas.'
              : 'Work the collection and processing queue assigned to your area.'
          }
        >
          <dl className="grid gap-3">
            <DetailRow label="Role">{user.role}</DetailRow>
            <DetailRow label="Account">{user.isActive ? 'Active' : 'Disabled'}</DetailRow>
            <DetailRow label="Phone">{user.phone ?? 'Not set'}</DetailRow>
          </dl>
          <Button asChild className="mt-4">
            <Link href={isAdmin ? '/admin' : '/operator'}>
              <Wrench aria-hidden="true" />
              Open {isAdmin ? 'admin' : 'operator'} area
            </Link>
          </Button>
        </Panel>

        <Panel
          title="Your account"
          description="Contact details and profile image are editable; your role is not."
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
              {isAdmin ? (
                <ShieldCheck className="size-5" aria-hidden="true" />
              ) : (
                <UserRound className="size-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">EcoTrash {user.role.toLowerCase()}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Role and account state are checked by the server on every request.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/dashboard/profile">
              <UserRound aria-hidden="true" />
              Edit profile
            </Link>
          </Button>
        </Panel>
      </div>
    </div>
  );
}
